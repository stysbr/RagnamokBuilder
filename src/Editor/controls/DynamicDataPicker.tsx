import { useEffect, useRef, useState } from 'react';
import { LightningBoltIcon } from '@radix-ui/react-icons';
import { useEditorStore } from '../store/useEditorStore';

const DYNAMIC_TAGS: Array<{ group: string; tags: Array<{ token: string; label: string }> }> = [
  {
    group: 'Post / Page',
    tags: [
      { token: '{post_title}', label: 'Post Title' },
      { token: '{post_excerpt}', label: 'Post Excerpt' },
      { token: '{post_url}', label: 'Post Permalink' },
      { token: '{post_id}', label: 'Post ID' },
      { token: '{post_meta:custom_key}', label: 'Custom Field' },
    ],
  },
  {
    group: 'Site',
    tags: [
      { token: '{site_title}', label: 'Site Title' },
      { token: '{site_url}', label: 'Site URL' },
      { token: '{current_year}', label: 'Current Year' },
    ],
  },
  {
    group: 'WooCommerce',
    tags: [
      { token: '{woo_price}', label: 'Product Price' },
      { token: '{woo_sku}', label: 'Product SKU' },
      { token: '{woo_stock}', label: 'Stock Status' },
    ],
  },
];

export function DynamicDataPicker({ onInsert }: { onInsert: (token: string) => void }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const customFields = useEditorStore((s) => s.cptSchema.customFields);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const groups = customFields.length > 0
    ? [
        ...DYNAMIC_TAGS,
        {
          group: 'Custom Fields / ACF',
          tags: customFields.map((cf) => ({
            token: `{post_meta:${cf.key}}`,
            label: cf.source === 'acf' ? `${cf.label} (ACF)` : cf.label,
          })),
        },
      ]
    : DYNAMIC_TAGS;

  return (
    <div ref={rootRef} style={{ position: 'relative', flexShrink: 0 }}>
      <button
        type="button"
        className={`rgmx-ed-btn ${open ? 'rgmx-ed-btn--active' : ''}`}
        onClick={() => setOpen((v) => !v)}
        title="Insert Dynamic Data tag"
        aria-label="Dynamic Data"
        style={{ padding: '0 7px' }}
      >
        <LightningBoltIcon width={12} height={12} aria-hidden />
      </button>
      {open && (
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: '32px',
            width: 210,
            maxHeight: 240,
            overflowY: 'auto',
            zIndex: 60,
            background: 'var(--rgmx-ui-panel)',
            border: '1px solid var(--rgmx-ui-border-strong)',
            borderRadius: 6,
            padding: 6,
            boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          {groups.map((g) => (
            <div key={g.group} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--rgmx-ui-muted)', padding: '2px 4px' }}>
                {g.group}
              </span>
              {g.tags.map((t) => (
                <button
                  key={t.token}
                  type="button"
                  className="rgmx-ed-btn"
                  style={{ justifyContent: 'space-between', height: 24, padding: '0 6px', border: 'none', background: 'transparent' }}
                  onClick={() => {
                    onInsert(t.token);
                    setOpen(false);
                  }}
                >
                  <span>{t.label}</span>
                  <code style={{ fontSize: 9.5, color: 'var(--rgmx-ui-accent-text)' }}>
                    {t.token.startsWith('{post_meta:') ? t.token.slice('{post_meta:'.length, -1) : t.token.replace(/^{|}$/g, '')}
                  </code>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
