import { useEffect } from 'react';
import {
  getClientFriendlyType,
  hasEditableBgImage,
  openWpMediaPicker,
} from '@shared/clientEditable';
import { useEditorStore } from '../store/useEditorStore';

export function ClientPopover({
  nodeId,
  onClose,
}: {
  nodeId: string;
  onClose: () => void;
}) {
  const node = useEditorStore((s) => s.elementsById[nodeId]);
  const components = useEditorStore((s) => s.components);
  const updateElementSettings = useEditorStore((s) => s.updateElementSettings);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!node) return null;

  const set = (patch: Record<string, unknown>) => updateElementSettings(node.id, patch);
  const str = (key: string) => (typeof node.settings[key] === 'string' ? (node.settings[key] as string) : '');
  const canPickMedia = Boolean(window.wp?.media);

  const pickImage = (targetKey: string, alsoAlt = false) => {
    openWpMediaPicker((selected) => {
      set({
        [targetKey]: selected.url,
        ...(alsoAlt && selected.alt && !str('alt') ? { alt: selected.alt } : {}),
      });
    }, `Select ${getClientFriendlyType(node)}`);
  };

  const renderFields = () => {
    if (node.name === 'heading' || node.name === 'text') {
      return (
        <label className="rgmx-client-field">
          <span>Text</span>
          <textarea rows={node.name === 'heading' ? 2 : 5} value={str('text')} onChange={(e) => set({ text: e.target.value })} />
        </label>
      );
    }

    if (node.name === 'button' || node.name === 'text-link') {
      const linkKey = 'href' in node.settings || !('url' in node.settings) ? 'href' : 'url';
      return (
        <>
          <label className="rgmx-client-field">
            <span>Label Text</span>
            <input type="text" value={str('text')} onChange={(e) => set({ text: e.target.value })} />
          </label>
          <label className="rgmx-client-field">
            <span>Link URL</span>
            <input type="url" placeholder="https://... or /page/" value={str(linkKey)} onChange={(e) => set({ [linkKey]: e.target.value })} />
          </label>
          <label className="rgmx-client-toggle">
            <input
              type="checkbox"
              checked={str('target') === '_blank'}
              onChange={(e) => set({ target: e.target.checked ? '_blank' : '' })}
            />
            <span>Open link in new tab</span>
          </label>
        </>
      );
    }

    if (node.name === 'rich-text') {
      return (
        <label className="rgmx-client-field">
          <span>Content</span>
          <textarea rows={7} value={str('content')} onChange={(e) => set({ content: e.target.value })} />
        </label>
      );
    }

    if (node.name === 'image' || node.name === 'site-logo') {
      const previewUrl = str('src');
      return (
        <>
          {previewUrl && (
            <div className="rgmx-client-img-preview">
              <img src={previewUrl} alt={str('alt')} />
            </div>
          )}
          <div className="rgmx-client-media-row">
            {canPickMedia && (
              <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={() => pickImage('src', node.name === 'image')}>
                Choose from Media Library
              </button>
            )}
          </div>
          <label className="rgmx-client-field">
            <span>Image URL</span>
            <input type="url" value={previewUrl} placeholder="https://..." onChange={(e) => set({ src: e.target.value })} />
          </label>
          {node.name === 'image' ? (
            <label className="rgmx-client-field">
              <span>Alt Text (for SEO &amp; Accessibility)</span>
              <input type="text" value={str('alt')} placeholder="Describe this image..." onChange={(e) => set({ alt: e.target.value })} />
            </label>
          ) : (
            <label className="rgmx-client-field">
              <span>Fallback Brand Text</span>
              <input type="text" value={str('text')} onChange={(e) => set({ text: e.target.value })} />
            </label>
          )}
        </>
      );
    }

    if (node.name === 'image-gallery') {
      return (
        <>
          <label className="rgmx-client-field">
            <span>Gallery Images (one per line: <code>url|alt text</code>)</span>
            <textarea rows={6} value={str('images')} onChange={(e) => set({ images: e.target.value })} />
          </label>
          {canPickMedia && (
            <button
              type="button"
              className="rgmx-ed-btn"
              onClick={() =>
                openWpMediaPicker((selected) => {
                  const line = selected.alt ? `${selected.url}|${selected.alt}` : selected.url;
                  const current = str('images').trim();
                  set({ images: current ? `${current}\n${line}` : line });
                }, 'Add Image to Gallery')
              }
            >
              + Add Image from Media Library
            </button>
          )}
        </>
      );
    }

    if (node.name === 'video') {
      return (
        <>
          <label className="rgmx-client-field">
            <span>Video URL</span>
            <input type="url" value={str('src')} placeholder="https://..." onChange={(e) => set({ src: e.target.value })} />
          </label>
          {canPickMedia && (
            <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={() => pickImage('src')}>
              Choose Video from Media Library
            </button>
          )}
        </>
      );
    }

    if (node.name === 'icon-box') {
      return (
        <>
          <label className="rgmx-client-field">
            <span>Title</span>
            <input type="text" value={str('title')} onChange={(e) => set({ title: e.target.value })} />
          </label>
          <label className="rgmx-client-field">
            <span>Description</span>
            <textarea rows={4} value={str('text')} onChange={(e) => set({ text: e.target.value })} />
          </label>
        </>
      );
    }

    if (node.name === 'list') {
      return (
        <label className="rgmx-client-field">
          <span>List Items (one item per line)</span>
          <textarea rows={6} value={str('items')} onChange={(e) => set({ items: e.target.value })} />
        </label>
      );
    }

    if (node.name === 'component') {
      const cid = str('component_id') || str('componentId');
      const master = components.find((c) => c.id === cid);
      const props = (node.settings.props && typeof node.settings.props === 'object'
        ? node.settings.props
        : {}) as Record<string, unknown>;
      const defs = master?.properties ?? [];

      return (
        <>
          {defs.map((prop) => {
            const val = typeof props[prop.key] === 'string' ? (props[prop.key] as string) : (prop.defaultValue ?? '');
            const isImg = /image|img|src|photo/i.test(prop.key);
            const isLong = /desc|body|content|text/i.test(prop.key) && val.length > 60;
            return (
              <div key={prop.key} className="rgmx-client-field">
                <span>{prop.label || prop.key}</span>
                {isLong ? (
                  <textarea
                    rows={3}
                    value={val}
                    onChange={(e) => set({ props: { ...props, [prop.key]: e.target.value } })}
                  />
                ) : (
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      type="text"
                      value={val}
                      style={{ flex: 1 }}
                      onChange={(e) => set({ props: { ...props, [prop.key]: e.target.value } })}
                    />
                    {isImg && canPickMedia && (
                      <button
                        type="button"
                        className="rgmx-ed-btn"
                        onClick={() =>
                          openWpMediaPicker((sel) => set({ props: { ...props, [prop.key]: sel.url } }), `Select ${prop.label}`)
                        }
                      >
                        Media
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </>
      );
    }

    if (hasEditableBgImage(node)) {
      const bg = str('_backgroundImage');
      return (
        <>
          {bg && (
            <div className="rgmx-client-img-preview">
              <img src={bg} alt="Background" />
            </div>
          )}
          {canPickMedia && (
            <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={() => pickImage('_backgroundImage')}>
              Change Background Image
            </button>
          )}
          <label className="rgmx-client-field">
            <span>Background Image URL</span>
            <input type="url" value={bg} placeholder="https://..." onChange={(e) => set({ _backgroundImage: e.target.value })} />
          </label>
        </>
      );
    }

    return null;
  };

  return (
    <div className="rgmx-client-popover-backdrop" onClick={onClose} role="presentation">
      <div
        className="rgmx-client-popover"
        role="dialog"
        aria-modal="true"
        aria-label={`Edit ${getClientFriendlyType(node)}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rgmx-client-popover__head">
          <strong>Edit {getClientFriendlyType(node)}</strong>
          <button type="button" className="rgmx-client-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="rgmx-client-popover__body">{renderFields()}</div>
        <div className="rgmx-client-popover__foot">
          <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
