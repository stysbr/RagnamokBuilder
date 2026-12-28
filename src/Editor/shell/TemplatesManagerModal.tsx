import { useCallback, useEffect, useState } from 'react';
import type { RagnamoxApiClient } from '@shared/apiClient';
import { useEditorStore } from '../store/useEditorStore';

interface ConditionRule {
  mode: 'include' | 'exclude';
  main: string;
  post_type?: string;
}

interface TemplateItem {
  id: number;
  title: string;
  type: string;
  conditions: ConditionRule[] | Record<string, unknown>;
  editUrl: string;
}

interface TemplatesManagerModalProps {
  open: boolean;
  client: RagnamoxApiClient;
  onClose: () => void;
  onNotify: (kind: 'ok' | 'error', text: string) => void;
}

const TEMPLATE_TYPES = ['header', 'footer', 'single', 'archive', 'search', '404', 'popup', 'product', 'shop', 'section'];

function scopeToRule(scope: string): ConditionRule {
  if (scope.startsWith('singular:')) {
    const pt = scope.slice('singular:'.length);
    if (pt) return { mode: 'include', main: 'singular', post_type: pt };
  }
  if (scope.startsWith('archive:')) {
    const pt = scope.slice('archive:'.length);
    if (pt) return { mode: 'include', main: 'archive', post_type: pt };
  }
  switch (scope) {
    case 'front_page': return { mode: 'include', main: 'front_page' };
    case 'all_posts': return { mode: 'include', main: 'singular', post_type: 'post' };
    case 'all_pages': return { mode: 'include', main: 'singular', post_type: 'page' };
    case 'archive': return { mode: 'include', main: 'archive' };
    case 'search': return { mode: 'include', main: 'search' };
    case '404': return { mode: 'include', main: '404' };
    case 'woocommerce': return { mode: 'include', main: 'woocommerce' };
    case 'products': return { mode: 'include', main: 'singular', post_type: 'product' };
    case 'shop': return { mode: 'include', main: 'shop' };
    default: return { mode: 'include', main: 'entire_site' };
  }
}

function ruleToScope(conditions: TemplateItem['conditions']): string {
  const rules = Array.isArray(conditions)
    ? conditions
    : (conditions && typeof conditions === 'object' && Array.isArray((conditions as { rules?: unknown }).rules)
      ? ((conditions as { rules: ConditionRule[] }).rules)
      : []);
  const first = rules[0];
  if (first && typeof first === 'object') {
    if (first.main === 'singular' && first.post_type === 'post') return 'all_posts';
    if (first.main === 'singular' && first.post_type === 'page') return 'all_pages';
    if (first.main === 'singular' && first.post_type === 'product') return 'products';
    if (first.main === 'singular' && first.post_type) return `singular:${first.post_type}`;
    if (first.main === 'archive' && first.post_type) return `archive:${first.post_type}`;
    if (first.main) return first.main;
  }
  if (!Array.isArray(conditions) && conditions && typeof conditions === 'object' && typeof conditions.scope === 'string') {
    return conditions.scope;
  }
  return 'entire_site';
}

function describeConditions(tpl: TemplateItem): string {
  const scope = ruleToScope(tpl.conditions);
  if (tpl.type === 'popup' && !Array.isArray(tpl.conditions) && tpl.conditions?.popup_trigger) {
    return `${String(tpl.conditions.popup_trigger)} · ${scope}`;
  }
  return scope;
}

export function TemplatesManagerModal({ open, client, onClose, onNotify }: TemplatesManagerModalProps) {
  const cptPostTypes = useEditorStore((s) => s.cptSchema.postTypes);
  const customPostTypes = cptPostTypes.filter((pt) => pt.name !== 'post' && pt.name !== 'page' && pt.name !== 'product');
  const [items, setItems] = useState<TemplateItem[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('header');
  const [scope, setScope] = useState('entire_site');
  const [popupTrigger, setPopupTrigger] = useState('click');
  const [popupValue, setPopupValue] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await client.get<{ templates: TemplateItem[] }>('/templates');
      setItems(res.templates ?? []);
    } catch {
      setItems([]);
    }
  }, [client]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  if (!open) return null;

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setType('header');
    setScope('entire_site');
    setPopupTrigger('click');
    setPopupValue('');
  };

  const startEdit = (tpl: TemplateItem) => {
    setEditingId(tpl.id);
    setTitle(tpl.title);
    setType(tpl.type);
    setScope(ruleToScope(tpl.conditions));
    if (!Array.isArray(tpl.conditions) && tpl.conditions) {
      setPopupTrigger(typeof tpl.conditions.popup_trigger === 'string' ? tpl.conditions.popup_trigger : 'click');
      setPopupValue(typeof tpl.conditions.popup_value === 'string' ? tpl.conditions.popup_value : '');
    } else {
      setPopupTrigger('click');
      setPopupValue('');
    }
  };

  const saveTemplate = async () => {
    if (!title.trim()) return;
    setBusy(true);
    try {
      const rule = scopeToRule(scope);
      const conditions =
        type === 'popup'
          ? { popup_trigger: popupTrigger, popup_value: popupValue, rules: [rule] }
          : [rule];
      await client.post('/templates', {
        ...(editingId ? { id: editingId } : {}),
        title: title.trim(),
        type,
        conditions,
      });
      const wasEdit = editingId !== null;
      const savedTitle = title.trim();
      resetForm();
      await load();
      onNotify('ok', `Template "${savedTitle}" ${wasEdit ? 'updated' : 'created'}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    setBusy(true);
    try {
      await client.delete(`/templates/${id}`);
      if (editingId === id) resetForm();
      await load();
      onNotify('ok', 'Template deleted.');
    } catch {
      onNotify('error', 'Failed to delete template.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rgmx-modal-backdrop" onClick={onClose}>
      <div className="rgmx-modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="rgmx-modal-head">
          <strong>Templates &amp; Popups Manager</strong>
          <button type="button" className="rgmx-ed-btn" onClick={onClose}>Close</button>
        </div>

        <div className="rgmx-ed-section-box" style={{ margin: '0 0 12px', display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div className="rgmx-ed-row">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Template name (e.g. Site Header)" style={{ flex: 1 }} />
            <select value={type} onChange={(e) => setType(e.target.value)} style={{ width: 118 }}>
              {TEMPLATE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          {type === 'popup' && (
            <div className="rgmx-ed-row">
              <select value={popupTrigger} onChange={(e) => setPopupTrigger(e.target.value)} style={{ width: 140 }}>
                <option value="click">Click Selector</option>
                <option value="exit_intent">Exit Intent</option>
                <option value="scroll_percent">Scroll %</option>
                <option value="time_delay">Time Delay (s)</option>
              </select>
              <input
                className="rgmx-ed-mono"
                value={popupValue}
                onChange={(e) => setPopupValue(e.target.value)}
                placeholder={popupTrigger === 'click' ? '.open-popup' : popupTrigger === 'scroll_percent' ? '50' : popupTrigger === 'time_delay' ? '3' : 'auto'}
              />
            </div>
          )}
          <select value={scope} onChange={(e) => setScope(e.target.value)}>
            <option value="entire_site">Display: Entire Site</option>
            <option value="front_page">Display: Front Page</option>
            <option value="all_posts">Display: All Posts</option>
            <option value="all_pages">Display: All Pages</option>
            <option value="archive">Display: Archives</option>
            <option value="search">Display: Search Results</option>
            <option value="404">Display: 404 Page</option>
            <option value="products">Display: WooCommerce Products</option>
            <option value="shop">Display: WooCommerce Shop</option>
            <option value="woocommerce">Display: All WooCommerce</option>
            {customPostTypes.length > 0 && (
              <optgroup label="Custom Post Types">
                {customPostTypes.map((pt) => (
                  <option key={`singular:${pt.name}`} value={`singular:${pt.name}`}>
                    Single: {pt.label} ({pt.name})
                  </option>
                ))}
                {customPostTypes
                  .filter((pt) => pt.hasArchive)
                  .map((pt) => (
                    <option key={`archive:${pt.name}`} value={`archive:${pt.name}`}>
                      Archive: {pt.label} ({pt.name})
                    </option>
                  ))}
              </optgroup>
            )}
          </select>
          <div className="rgmx-ed-row">
            <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" style={{ flex: 1 }} disabled={busy || !title.trim()} onClick={() => void saveTemplate()}>
              {editingId ? `Update Template #${editingId}` : '+ Create Template'}
            </button>
            {editingId && (
              <button type="button" className="rgmx-ed-btn" onClick={resetForm}>Cancel</button>
            )}
          </div>
        </div>

        <div className="rgmx-modal-list">
          {items.length === 0 ? (
            <p className="rgmx-ed-muted" style={{ margin: 0 }}>No templates or popups yet.</p>
          ) : (
            items.map((tpl) => (
              <div key={tpl.id} className="rgmx-modal-row">
                <div>
                  <strong style={{ fontSize: 12 }}>{tpl.title}</strong>
                  <div style={{ fontSize: 10.5, color: 'var(--rgmx-ui-muted)' }}>
                    <code>{tpl.type}</code> · #{tpl.id} · {describeConditions(tpl)}
                  </div>
                </div>
                <div className="rgmx-ed-row">
                  <button type="button" className="rgmx-ed-btn" onClick={() => startEdit(tpl)}>Conditions</button>
                  <a href={tpl.editUrl} className="rgmx-ed-btn rgmx-ed-btn--primary" style={{ textDecoration: 'none' }}>Design</a>
                  <button type="button" className="rgmx-ed-btn" disabled={busy} onClick={() => void remove(tpl.id)}>×</button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
