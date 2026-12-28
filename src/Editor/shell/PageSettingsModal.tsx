import { useEffect, useState } from 'react';
import type { RagnamoxApiClient } from '@shared/apiClient';
import type { PageSeoSettings } from '@shared/pageSettings';
import { useEditorStore } from '../store/useEditorStore';
import { DynamicDataPicker } from '../controls/DynamicDataPicker';

interface PageSettingsModalProps {
  open: boolean;
  client: RagnamoxApiClient;
  onClose: () => void;
  onNotify: (kind: 'ok' | 'error', text: string) => void;
}

type SettingsTab = 'seo' | 'social' | 'schema' | 'perf';

const ROBOTS_OPTIONS = [
  { key: 'noindex', label: 'noindex' },
  { key: 'nofollow', label: 'nofollow' },
  { key: 'noarchive', label: 'noarchive' },
  { key: 'nosnippet', label: 'nosnippet' },
  { key: 'noimageindex', label: 'noimageindex' },
  { key: 'notranslate', label: 'notranslate' },
];

export function PageSettingsModal({ open, client, onClose, onNotify }: PageSettingsModalProps) {
  const pageId = useEditorStore((s) => s.pageId);
  const pageTitle = useEditorStore((s) => s.pageTitle);
  const canUnfilteredHtml = useEditorStore((s) => s.canUnfilteredHtml);
  const setPageSettings = useEditorStore((s) => s.setPageSettings);
  const [draft, setDraft] = useState<PageSeoSettings>(() => useEditorStore.getState().pageSettings);
  const [tab, setTab] = useState<SettingsTab>('seo');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setDraft(useEditorStore.getState().pageSettings);
  }, [open, pageId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const pageSettings = draft;
  const patch = (next: Partial<PageSeoSettings>) => {
    setDraft((prev) => ({ ...prev, ...next }));
  };

  const toggleRobot = (key: string) => {
    const exists = pageSettings.meta_robots.includes(key);
    patch({
      meta_robots: exists
        ? pageSettings.meta_robots.filter((r) => r !== key)
        : [...pageSettings.meta_robots, key],
    });
  };

  const jsonInvalid = (() => {
    const raw = pageSettings.schema_json_ld.trim();
    if (!raw) return false;
    try {
      const parsed = JSON.parse(raw);
      return !parsed || typeof parsed !== 'object';
    } catch {
      return true;
    }
  })();

  const pickOgMedia = () => {
    const mediaFactory = window.wp?.media;
    if (!mediaFactory) return;
    const frame = mediaFactory({ title: 'Select Social Share Image', button: { text: 'Use Image' }, multiple: false });
    frame.on('select', () => {
      const first = frame.state().get('selection').first();
      const selected = first ? first.toJSON() : null;
      if (selected?.url) {
        patch({ og_image: selected.url });
      }
    });
    frame.open();
  };

  const handleSave = async () => {
    if (jsonInvalid) {
      onNotify('error', 'Fix invalid JSON-LD syntax before saving.');
      return;
    }
    setBusy(true);
    try {
      const payload: Partial<PageSeoSettings> = canUnfilteredHtml
        ? pageSettings
        : (() => {
            const { page_head_code: _omit, ...rest } = pageSettings;
            return rest;
          })();
      const res = await client.post<{ saved: boolean; settings?: PageSeoSettings; canUnfilteredHtml?: boolean; error?: string }>(
        `/pages/${pageId}/settings`,
        { settings: payload },
      );
      setPageSettings(res.settings ?? pageSettings, false);
      if (typeof res.canUnfilteredHtml === 'boolean') {
        useEditorStore.setState({ canUnfilteredHtml: res.canUnfilteredHtml });
      }
      onNotify('ok', 'Page SEO & performance settings saved.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save page settings.');
    } finally {
      setBusy(false);
    }
  };

  const previewTitle = pageSettings.og_title || pageSettings.document_title || pageTitle || 'Untitled Page';
  const previewDesc = pageSettings.og_description || pageSettings.meta_description || 'Page summary shown on search results and social media previews.';

  return (
    <div className="rgmx-modal-backdrop" onClick={onClose}>
      <div className="rgmx-modal-panel" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div className="rgmx-modal-head">
          <strong>Page SEO &amp; Optimization — #{pageId}</strong>
          <button type="button" className="rgmx-ed-btn" onClick={onClose}>Close</button>
        </div>

        <div className="rgmx-ed-row" style={{ gap: 6, marginBottom: 12 }}>
          {([
            ['seo', 'SEO'],
            ['social', 'Social / OG'],
            ['schema', 'JSON-LD & Code'],
            ['perf', 'Performance'],
          ] as Array<[SettingsTab, string]>).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`rgmx-ed-btn ${tab === id ? 'rgmx-ed-btn--active' : ''}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'seo' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="rgmx-ed-ctrl">
              <span>Document Title ({pageSettings.document_title.length}/60)</span>
              <div style={{ display: 'flex', gap: 5 }}>
                <input
                  value={pageSettings.document_title}
                  placeholder={pageTitle || 'Custom <title> tag...'}
                  onChange={(e) => patch({ document_title: e.target.value })}
                  style={{ flex: 1 }}
                />
                <DynamicDataPicker onInsert={(token) => patch({ document_title: `${pageSettings.document_title} ${token}`.trim() })} />
              </div>
            </div>

            <div className="rgmx-ed-ctrl">
              <span>Meta Description ({pageSettings.meta_description.length}/160)</span>
              <textarea
                rows={3}
                value={pageSettings.meta_description}
                placeholder="Concise summary for search engines..."
                onChange={(e) => patch({ meta_description: e.target.value })}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 3 }}>
                <DynamicDataPicker onInsert={(token) => patch({ meta_description: `${pageSettings.meta_description} ${token}`.trim() })} />
              </div>
            </div>

            <div className="rgmx-ed-ctrl">
              <span>Meta Keywords</span>
              <input
                value={pageSettings.meta_keywords}
                placeholder="keyword one, keyword two"
                onChange={(e) => patch({ meta_keywords: e.target.value })}
              />
            </div>

            <div className="rgmx-ed-ctrl">
              <span>Canonical URL (optional override)</span>
              <input
                className="rgmx-ed-mono"
                value={pageSettings.canonical_url}
                placeholder="https://example.com/canonical-page/"
                onChange={(e) => patch({ canonical_url: e.target.value })}
              />
            </div>

            <div className="rgmx-ed-ctrl">
              <span>Meta Robots Directives</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {ROBOTS_OPTIONS.map((opt) => (
                  <label key={opt.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
                    <input
                      type="checkbox"
                      style={{ width: 'auto' }}
                      checked={pageSettings.meta_robots.includes(opt.key)}
                      onChange={() => toggleRobot(opt.key)}
                    />
                    <code>{opt.label}</code>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'social' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="rgmx-ed-ctrl">
              <span>Open Graph Title</span>
              <input
                value={pageSettings.og_title}
                placeholder={pageSettings.document_title || pageTitle}
                onChange={(e) => patch({ og_title: e.target.value })}
              />
            </div>
            <div className="rgmx-ed-ctrl">
              <span>Open Graph Description</span>
              <textarea
                rows={2}
                value={pageSettings.og_description}
                placeholder={pageSettings.meta_description || 'Defaults to Meta Description or excerpt'}
                onChange={(e) => patch({ og_description: e.target.value })}
              />
            </div>
            <div className="rgmx-ed-ctrl">
              <span>Open Graph Image URL</span>
              <div style={{ display: 'flex', gap: 5 }}>
                <input
                  value={pageSettings.og_image}
                  placeholder="https://... (defaults to Featured Image)"
                  onChange={(e) => patch({ og_image: e.target.value })}
                  style={{ flex: 1 }}
                />
                {window.wp?.media && (
                  <button type="button" className="rgmx-ed-btn" onClick={pickOgMedia}>Media</button>
                )}
              </div>
            </div>

            <div className="rgmx-ed-section-box" style={{ margin: '4px 0 0', overflow: 'hidden', padding: 0 }}>
              {pageSettings.og_image && (
                <img src={pageSettings.og_image} alt="" style={{ width: '100%', maxHeight: 150, objectFit: 'cover', display: 'block' }} />
              )}
              <div style={{ padding: 10 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>{previewTitle}</div>
                <div style={{ fontSize: 11, opacity: 0.72, marginTop: 3 }}>{previewDesc}</div>
              </div>
            </div>
          </div>
        )}

        {tab === 'schema' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="rgmx-ed-ctrl">
              <span>
                JSON-LD Schema{' '}
                {jsonInvalid ? (
                  <code style={{ color: '#f87171' }}>Invalid JSON</code>
                ) : pageSettings.schema_json_ld.trim() ? (
                  <code style={{ color: 'var(--rgmx-ui-accent-text)' }}>Valid JSON</code>
                ) : null}
              </span>
              <textarea
                rows={7}
                className="rgmx-ed-mono"
                value={pageSettings.schema_json_ld}
                placeholder={'{\n  "@context": "https://schema.org",\n  "@type": "WebPage",\n  "name": "Example"\n}'}
                onChange={(e) => patch({ schema_json_ld: e.target.value })}
              />
            </div>

            <div className="rgmx-ed-ctrl">
              <span>Custom Head Code (this page only)</span>
              <textarea
                rows={4}
                className="rgmx-ed-mono"
                value={pageSettings.page_head_code}
                placeholder={canUnfilteredHtml ? '<!-- per-page meta/script -->' : 'Requires unfiltered_html permission'}
                readOnly={!canUnfilteredHtml}
                aria-readonly={!canUnfilteredHtml}
                aria-describedby={!canUnfilteredHtml ? 'rgmx-head-code-perm-note' : undefined}
                style={!canUnfilteredHtml ? { opacity: 0.65, cursor: 'not-allowed' } : undefined}
                onChange={(e) => {
                  if (!canUnfilteredHtml) return;
                  patch({ page_head_code: e.target.value });
                }}
              />
              {!canUnfilteredHtml && (
                <small id="rgmx-head-code-perm-note" style={{ fontSize: 11, opacity: 0.85, color: '#fbbf24' }}>
                  Read-only: your account lacks the <code>unfiltered_html</code> capability. Existing head code is preserved on save.
                </small>
              )}
            </div>
          </div>
        )}

        {tab === 'perf' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="rgmx-ed-ctrl">
              <span>Body CSS Classes</span>
              <input
                className="rgmx-ed-mono"
                value={pageSettings.body_classes}
                placeholder="landing-dark hero-flush"
                onChange={(e) => patch({ body_classes: e.target.value })}
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
              <input
                type="checkbox"
                style={{ width: 'auto' }}
                checked={pageSettings.disable_lazy_load}
                onChange={(e) => patch({ disable_lazy_load: e.target.checked })}
              />
              Disable lazy loading on this page (force <code>loading="eager"</code> for LCP images)
            </label>
          </div>
        )}

        <div className="rgmx-ed-row" style={{ marginTop: 14, justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="rgmx-ed-btn" onClick={onClose}>Close</button>
          <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" disabled={busy || jsonInvalid} onClick={() => void handleSave()}>
            {busy ? 'Saving...' : 'Save Page Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}
