import { useEffect, useMemo, useState } from 'react';
import {
  buildLibraryPackageV2,
  downloadSnippetFile,
  slugifySnippetTitle,
  type SnippetKind,
  type SnippetLicense,
} from '@shared/snippetV2';
import { useEditorStore } from '../store/useEditorStore';

interface ExportLibraryModalProps {
  open: boolean;
  targetRootId: string | null;
  onClose: () => void;
  onNotify: (kind: 'ok' | 'error', text: string) => void;
}

const KIND_OPTIONS: Array<{ value: SnippetKind; label: string }> = [
  { value: 'section', label: 'Section' },
  { value: 'page', label: 'Full Page' },
  { value: 'component', label: 'Component' },
  { value: 'motion-pack', label: 'Motion Pack' },
  { value: 'hover-pack', label: 'Hover Pack' },
  { value: 'style-kit', label: 'Style Kit' },
];

export function ExportLibraryModal({ open, targetRootId, onClose, onNotify }: ExportLibraryModalProps) {
  const elementsById = useEditorStore((s) => s.elementsById);
  const rootIds = useEditorStore((s) => s.rootIds);
  const pageTitle = useEditorStore((s) => s.pageTitle);
  const globalStyles = useEditorStore((s) => s.globalStyles);
  const timelines = useEditorStore((s) => s.timelines);
  const components = useEditorStore((s) => s.components);

  const targetNode = targetRootId ? elementsById[targetRootId] : null;
  const defaultTitle = targetNode ? (targetNode.label || targetNode.name) : (pageTitle || 'Ragnamox Package');
  const defaultKind: SnippetKind = targetNode
    ? (targetNode.name === 'component' ? 'component' : 'section')
    : 'page';

  const [title, setTitle] = useState(defaultTitle);
  const [description, setDescription] = useState('');
  const [kind, setKind] = useState<SnippetKind>(defaultKind);
  const [category, setCategory] = useState('general');
  const [tagsRaw, setTagsRaw] = useState('');
  const [license, setLicense] = useState<SnippetLicense>('free-mit');

  useEffect(() => {
    if (open) {
      setTitle(defaultTitle);
      setKind(defaultKind);
      setDescription('');
      setTagsRaw('');
    }
  }, [open, targetRootId, defaultTitle, defaultKind]);

  const built = useMemo(() => {
    if (!open) return null;
    return buildLibraryPackageV2({
      elementsById,
      rootIds,
      targetRootId,
      globalStyles,
      timelines,
      components,
      meta: {
        title: title.trim() || defaultTitle,
        slug: slugifySnippetTitle(title.trim() || defaultTitle),
        description,
        kind,
        category,
        tags: tagsRaw.split(',').map((t) => t.trim()).filter(Boolean),
        license,
      },
    });
  }, [open, elementsById, rootIds, targetRootId, globalStyles, timelines, components, title, defaultTitle, description, kind, category, tagsRaw, license]);

  if (!open) return null;

  const handleDownload = () => {
    if (!built) {
      onNotify('error', 'No elements available to export.');
      return;
    }
    downloadSnippetFile(built.pkg);
    onNotify('ok', `Exported ${built.pkg.meta.slug}.ragnamox.json`);
    onClose();
  };

  const handleCopyJson = async () => {
    if (!built) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(built.pkg, null, 2));
      onNotify('ok', 'Copied ragnamox-snippet v2 JSON to clipboard.');
    } catch {
      onNotify('error', 'Clipboard write blocked by browser.');
    }
  };

  const isPureNative = built
    ? !built.pkg.security.containsCustomHtml && !built.pkg.security.containsJs
    : true;

  return (
    <div
      className="rgmx-ed-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Export Library Package"
      onClick={onClose}
    >
      <div className="rgmx-ed-modal" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
        <div className="rgmx-ed-modal__head">
          <strong>Export Library Package (.ragnamox.json)</strong>
          <button type="button" className="rgmx-ed-btn" onClick={onClose}>×</button>
        </div>

        <div className="rgmx-ed-modal__body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 11, color: 'var(--rgmx-ui-muted)' }}>
            Scope: <code style={{ color: 'var(--rgmx-ui-accent)' }}>{targetNode ? `#${targetNode.id} (${targetNode.name})` : 'Full Page'}</code>
          </div>

          <label className="rgmx-mt-field">
            <span>Package Title</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Terminal Split Hero" />
          </label>

          <label className="rgmx-mt-field">
            <span>Description</span>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description of layout, hover states, or motion..." />
          </label>

          <div className="rgmx-ed-row">
            <label className="rgmx-mt-field">
              <span>Kind</span>
              <select value={kind} onChange={(e) => setKind(e.target.value as SnippetKind)}>
                {KIND_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
            <label className="rgmx-mt-field">
              <span>Category</span>
              <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="hero, pricing, faq..." />
            </label>
          </div>

          <div className="rgmx-ed-row">
            <label className="rgmx-mt-field">
              <span>Tags (comma-separated)</span>
              <input value={tagsRaw} onChange={(e) => setTagsRaw(e.target.value)} placeholder="dark, gsap, saas" />
            </label>
            <label className="rgmx-mt-field">
              <span>License</span>
              <select value={license} onChange={(e) => setLicense(e.target.value as SnippetLicense)}>
                <option value="free-mit">Free (MIT)</option>
                <option value="free-cc0">Free (CC0)</option>
                <option value="commercial-single">Commercial Single</option>
              </select>
            </label>
          </div>

          {built && (
            <div className="rgmx-ed-section-box" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                <strong>Preflight Check</strong>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: isPureNative ? 'var(--rgmx-ui-accent-soft)' : 'rgba(251,191,36,0.16)',
                    color: isPureNative ? 'var(--rgmx-ui-accent)' : '#fde68a',
                  }}
                >
                  {isPureNative ? 'Pure Native' : 'Custom HTML/JS'}
                </span>
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--rgmx-ui-muted)', fontFamily: 'ui-monospace, monospace' }}>
                {built.pkg.elements.length} el · {built.pkg.globalClasses.length} class · {built.pkg.variables.length} var · {built.pkg.components.length} cmp · {built.pkg.timelines.length} gsap · {built.pkg.fonts.length} font
              </div>
              {built.report.warnings.map((w, i) => (
                <div key={i} style={{ fontSize: 10.5, color: '#fde68a' }}>• {w}</div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, paddingTop: 4 }}>
            <button type="button" className="rgmx-ed-btn" onClick={() => void handleCopyJson()} disabled={!built}>
              Copy JSON
            </button>
            <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={handleDownload} disabled={!built}>
              Download .ragnamox.json
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
