import type { CSSProperties, MouseEvent } from 'react';
import type { ElementNode } from '@shared/element';
import { sanitizeEditorHtml, sanitizeEditorSvg } from '@shared/htmlSanitizer';

export interface LeafRenderActions {
  onFocusOverlay?: (id: string) => void;
  onAddStarter?: (id: string) => void;
}

const cardStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  padding: '18px 16px',
  border: '1.5px dashed rgba(100, 116, 139, 0.45)',
  borderRadius: 10,
  background: 'rgba(241, 245, 249, 0.72)',
  color: '#334155',
  fontSize: 12,
  lineHeight: 1.45,
  textAlign: 'center',
  width: '100%',
  minHeight: 74,
};

const titleStyle: CSSProperties = {
  fontWeight: 700,
  fontSize: 12.5,
  color: '#0f172a',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
};

const hintStyle: CSSProperties = {
  fontSize: 11.5,
  color: '#64748b',
  maxWidth: 360,
};

const actionRowStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  flexWrap: 'wrap',
  justifyContent: 'center',
  marginTop: 2,
};

const btnStyle: CSSProperties = {
  padding: '5px 10px',
  fontSize: 11.5,
  fontWeight: 600,
  borderRadius: 6,
  border: '1px solid #cbd5e1',
  background: '#ffffff',
  color: '#0f172a',
  cursor: 'pointer',
};

const primaryBtnStyle: CSSProperties = {
  ...btnStyle,
  borderColor: '#16a34a',
  background: '#16a34a',
  color: '#ffffff',
};

function stopClick(e: MouseEvent, fn?: () => void) {
  e.stopPropagation();
  fn?.();
}

export function renderLeafContent(node: ElementNode, previewMode = false, actions?: LeafRenderActions) {
  if (node.name === 'heading') {
    const text = typeof node.settings.text === 'string' && node.settings.text.trim() ? node.settings.text : '';
    return <span>{text || (previewMode ? '' : 'Heading Text')}</span>;
  }
  if (node.name === 'text') {
    const text = typeof node.settings.text === 'string' && node.settings.text.trim() ? node.settings.text : '';
    return <span>{text || (previewMode ? '' : 'Paragraph text — double-click to edit.')}</span>;
  }
  if (node.name === 'button') {
    const text = typeof node.settings.text === 'string' && node.settings.text.trim() ? node.settings.text : '';
    return <span>{text || 'Button'}</span>;
  }
  if (node.name === 'image') {
    const src = typeof node.settings.src === 'string' ? node.settings.src : '';
    const alt = typeof node.settings.alt === 'string' ? node.settings.alt : '';
    return src ? (
      <img src={src} alt={alt} style={{ maxWidth: '100%', height: 'auto', display: 'block' }} />
    ) : previewMode ? null : (
      <div style={cardStyle}>
        <strong style={titleStyle}>Image</strong>
        <span style={hintStyle}>Select an image from the Media Library or paste an image URL in the Content tab.</span>
      </div>
    );
  }
  if (node.name === 'svg') {
    const markup = typeof node.settings.svg === 'string' ? node.settings.svg : typeof node.settings.html === 'string' ? node.settings.html : '';
    const safeSvg = markup ? sanitizeEditorSvg(markup) : '';
    return safeSvg ? (
      <div dangerouslySetInnerHTML={{ __html: safeSvg }} />
    ) : previewMode ? null : (
      <div style={cardStyle}>
        <strong style={titleStyle}>Inline SVG</strong>
        <span style={hintStyle}>Paste SVG markup in the Content tab.</span>
      </div>
    );
  }
  if (node.name === 'video') {
    const src = typeof node.settings.src === 'string' ? node.settings.src : '';
    return src ? (
      <video src={src} controls style={{ maxWidth: '100%', display: 'block' }} />
    ) : previewMode ? null : (
      <div style={cardStyle}>
        <strong style={titleStyle}>Video</strong>
        <span style={hintStyle}>Set a video URL or choose from the Media Library in the Content tab.</span>
      </div>
    );
  }
  if (node.name === 'component') {
    const rawCid = node.settings.component_id ?? node.settings.componentId;
    const cid = typeof rawCid === 'string' && rawCid.trim() !== '' ? rawCid : 'unset';
    return (
      <div style={{ ...cardStyle, borderColor: 'rgba(22, 163, 74, 0.5)', background: 'rgba(240, 253, 244, 0.8)' }}>
        <strong style={titleStyle}>Component: {cid}</strong>
        <span style={hintStyle}>Edit instance props in the Content tab or open the master component.</span>
      </div>
    );
  }
  if (node.name === 'template') {
    const rawTid = node.settings.template_id ?? node.settings.templateId;
    const tid = typeof rawTid === 'string' || typeof rawTid === 'number' ? (String(rawTid).trim() || 'unset') : 'unset';
    return (
      <div style={{ ...cardStyle, borderColor: 'rgba(2, 132, 199, 0.45)', background: 'rgba(240, 249, 255, 0.8)' }}>
        <strong style={titleStyle}>Template #{tid}</strong>
        <span style={hintStyle}>Choose which saved template to embed in the Content tab.</span>
      </div>
    );
  }
  if (node.name === 'shortcode') {
    const sc = typeof node.settings.shortcode === 'string' && node.settings.shortcode.trim() ? node.settings.shortcode : '[shortcode]';
    return <code style={{ padding: '4px 8px', background: '#f1f5f9', borderRadius: 5, fontSize: 12 }}>{sc}</code>;
  }

  // Interactive widgets with clear visual framing & 1-click actions
  if (node.name === 'offcanvas') {
    if (previewMode) return null;
    return (
      <div style={{ ...cardStyle, borderColor: 'rgba(14, 165, 233, 0.55)', background: 'rgba(240, 249, 255, 0.85)' }}>
        <strong style={titleStyle}>Offcanvas Drawer</strong>
        <span style={hintStyle}>
          Slide-out panel hidden by default on the live site. Add elements inside, then connect a Toggle/Button interaction to open <code>#{node.id}</code>.
        </span>
        <div style={actionRowStyle}>
          {actions?.onFocusOverlay && (
            <button type="button" style={primaryBtnStyle} onClick={(e) => stopClick(e, () => actions.onFocusOverlay?.(node.id))}>
              Open Focus View
            </button>
          )}
          {actions?.onAddStarter && (
            <button type="button" style={btnStyle} onClick={(e) => stopClick(e, () => actions.onAddStarter?.(node.id))}>
              + Starter Content
            </button>
          )}
        </div>
      </div>
    );
  }
  if (node.name === 'toggle') {
    const label = typeof node.settings.text === 'string' && node.settings.text.trim() ? node.settings.text : 'Toggle Menu';
    return (
      <div style={{ display: 'inline-flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
        <button
          type="button"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 14px',
            borderRadius: 8,
            border: '1px solid #cbd5e1',
            background: '#f8fafc',
            color: '#0f172a',
            font: 'inherit',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <span>{label}</span>
        </button>
        {!previewMode && (
          <span style={{ fontSize: 10.5, color: '#64748b' }}>
            Toggle trigger — set target in Content or add an Interaction in Style tab.
          </span>
        )}
      </div>
    );
  }
  if (node.name === 'dropdown') {
    if (previewMode) return null;
    const label = typeof node.settings.label === 'string' && node.settings.label.trim() ? node.settings.label : 'Dropdown Menu';
    return (
      <div style={{ ...cardStyle, borderColor: 'rgba(99, 102, 241, 0.45)', background: 'rgba(238, 242, 255, 0.8)' }}>
        <strong style={titleStyle}>{label} ▾</strong>
        <span style={hintStyle}>Add links or panels inside to populate the dropdown menu.</span>
        <div style={actionRowStyle}>
          {actions?.onFocusOverlay && (
            <button type="button" style={primaryBtnStyle} onClick={(e) => stopClick(e, () => actions.onFocusOverlay?.(node.id))}>
              Open Focus View
            </button>
          )}
          {actions?.onAddStarter && (
            <button type="button" style={btnStyle} onClick={(e) => stopClick(e, () => actions.onAddStarter?.(node.id))}>
              + Starter Links
            </button>
          )}
        </div>
      </div>
    );
  }
  if (node.name === 'accordion-nested') {
    if (previewMode) return null;
    return (
      <div style={cardStyle}>
        <strong style={titleStyle}>Accordion</strong>
        <span style={hintStyle}>Add nested blocks inside (each item expands/collapses on click).</span>
      </div>
    );
  }
  if (node.name === 'tabs-nested') {
    if (previewMode) return null;
    return (
      <div style={cardStyle}>
        <div style={{ display: 'inline-flex', gap: 6, marginBottom: 2 }}>
          <span style={{ padding: '3px 10px', borderRadius: 5, background: '#0f172a', color: '#fff', fontSize: 11, fontWeight: 600 }}>Tab 1</span>
          <span style={{ padding: '3px 10px', borderRadius: 5, background: '#e2e8f0', color: '#475569', fontSize: 11, fontWeight: 600 }}>Tab 2</span>
        </div>
        <span style={hintStyle}>Drop child blocks inside to create tab triggers and panels.</span>
      </div>
    );
  }
  if (node.name === 'nav-nested') {
    if (previewMode) return null;
    return (
      <div style={cardStyle}>
        <strong style={titleStyle}>Nested Navigation</strong>
        <span style={hintStyle}>Drop links, dropdowns, buttons, or an offcanvas trigger inside.</span>
      </div>
    );
  }

  // Empty layout containers
  if (node.name === 'section' || node.name === 'container' || node.name === 'block' || node.name === 'div' || node.name === 'slot' || node.name === 'form-field-group') {
    if (previewMode) return null;
    const labelMap: Record<string, string> = {
      section: 'Empty Section',
      container: 'Empty Container',
      block: 'Empty Block',
      div: 'Empty Div',
      slot: 'Component Slot',
      'form-field-group': 'Form Field Group',
    };
    return (
      <div style={{ ...cardStyle, minHeight: 54, padding: '12px 14px', background: 'rgba(248, 250, 252, 0.55)' }}>
        <span style={{ fontSize: 11.5, color: '#64748b', fontWeight: 500 }}>
          {labelMap[node.name] ?? node.name} — drop elements inside
        </span>
      </div>
    );
  }

  // Atomic Form widgets
  if (node.name === 'form-input') {
    const label = typeof node.settings.label === 'string' ? node.settings.label : '';
    const ph = typeof node.settings.placeholder === 'string' ? node.settings.placeholder : '';
    const type = typeof node.settings.input_type === 'string' ? node.settings.input_type : 'text';
    const req = Boolean(node.settings.required);
    return (
      <div className="rgmx-field" style={{ pointerEvents: 'none' }}>
        {label && <label className="rgmx-field-label">{label}{req ? <span className="rgmx-field-req"> *</span> : null}</label>}
        <input className="rgmx-field-control" type={type} placeholder={ph} readOnly tabIndex={-1} />
      </div>
    );
  }
  if (node.name === 'form-textarea') {
    const label = typeof node.settings.label === 'string' ? node.settings.label : '';
    const ph = typeof node.settings.placeholder === 'string' ? node.settings.placeholder : '';
    const rows = typeof node.settings.rows === 'number' ? node.settings.rows : 4;
    const req = Boolean(node.settings.required);
    return (
      <div className="rgmx-field" style={{ pointerEvents: 'none' }}>
        {label && <label className="rgmx-field-label">{label}{req ? <span className="rgmx-field-req"> *</span> : null}</label>}
        <textarea className="rgmx-field-control" rows={rows} placeholder={ph} readOnly tabIndex={-1} />
      </div>
    );
  }
  if (node.name === 'form-select') {
    const label = typeof node.settings.label === 'string' ? node.settings.label : '';
    const ph = typeof node.settings.placeholder === 'string' ? node.settings.placeholder : '';
    const raw = typeof node.settings.options === 'string' ? node.settings.options : '';
    const req = Boolean(node.settings.required);
    const opts = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    return (
      <div className="rgmx-field" style={{ pointerEvents: 'none' }}>
        {label && <label className="rgmx-field-label">{label}{req ? <span className="rgmx-field-req"> *</span> : null}</label>}
        <select className="rgmx-field-control" tabIndex={-1} defaultValue="">
          {ph && <option value="">{ph}</option>}
          {opts.map((line) => {
            const [val, txt] = line.split('|');
            return <option key={val} value={val}>{txt || val}</option>;
          })}
        </select>
      </div>
    );
  }
  if (node.name === 'form-checkbox') {
    const label = typeof node.settings.label === 'string' ? node.settings.label : 'Checkbox';
    const req = Boolean(node.settings.required);
    return (
      <div className="rgmx-field" style={{ pointerEvents: 'none' }}>
        <label className="rgmx-field-check">
          <input type="checkbox" checked={Boolean(node.settings.default_checked)} readOnly tabIndex={-1} />
          <span>{label}{req ? <span className="rgmx-field-req"> *</span> : null}</span>
        </label>
      </div>
    );
  }
  if (node.name === 'form-radio') {
    const label = typeof node.settings.label === 'string' ? node.settings.label : '';
    const raw = typeof node.settings.options === 'string' ? node.settings.options : '';
    const req = Boolean(node.settings.required);
    const opts = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    return (
      <div className="rgmx-field" style={{ pointerEvents: 'none' }}>
        {label && <div className="rgmx-field-label">{label}{req ? <span className="rgmx-field-req"> *</span> : null}</div>}
        <div className="rgmx-field-radio-list">
          {opts.map((line) => {
            const [val, txt] = line.split('|');
            return (
              <label key={val} className="rgmx-field-check">
                <input type="radio" readOnly tabIndex={-1} />
                <span>{txt || val}</span>
              </label>
            );
          })}
        </div>
      </div>
    );
  }
  if (node.name === 'form-submit') {
    const text = typeof node.settings.text === 'string' && node.settings.text ? node.settings.text : 'Send Message';
    return <button type="button" className="rgmx-form-submit" style={{ pointerEvents: 'none' }}>{text}</button>;
  }
  if (node.name === 'form') {
    if (previewMode) return null;
    return (
      <div style={cardStyle}>
        <strong style={titleStyle}>Atomic Form</strong>
        <span style={hintStyle}>Select this form and click <strong>+ Insert Contact Form Preset</strong> or add field elements inside.</span>
      </div>
    );
  }
  if (node.name === 'divider') {
    const lbl = typeof node.settings.label === 'string' ? node.settings.label.trim() : '';
    return lbl ? (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%' }}>
        <span style={{ flex: 1, height: 1, background: 'rgba(148,163,184,0.4)' }} />
        <span style={{ fontSize: 12, opacity: 0.75 }}>{lbl}</span>
        <span style={{ flex: 1, height: 1, background: 'rgba(148,163,184,0.4)' }} />
      </div>
    ) : (
      <hr style={{ border: 0, borderTop: '1px solid rgba(148,163,184,0.45)', width: '100%', margin: '12px 0' }} />
    );
  }
  if (node.name === 'spacer') {
    const h = typeof node.settings.height === 'string' && node.settings.height.trim() ? node.settings.height.trim() : '3rem';
    return <div style={{ height: h, outline: previewMode ? 'none' : '1px dashed rgba(148,163,184,0.28)' }} />;
  }
  if (node.name === 'text-link') {
    const txt = typeof node.settings.text === 'string' && node.settings.text ? node.settings.text : 'Learn more →';
    return <span style={{ textDecoration: 'underline', cursor: 'pointer' }}>{txt}</span>;
  }
  if (node.name === 'rich-text') {
    const html = typeof node.settings.content === 'string' ? node.settings.content : typeof node.settings.text === 'string' ? node.settings.text : '<p>Rich text block...</p>';
    return <div dangerouslySetInnerHTML={{ __html: sanitizeEditorHtml(html) }} />;
  }
  if (node.name === 'icon-box') {
    const icon = typeof node.settings.icon === 'string' ? node.settings.icon : '★';
    const title = typeof node.settings.title === 'string' ? node.settings.title : 'Feature Title';
    const text = typeof node.settings.text === 'string' ? node.settings.text : 'Short crisp explanation of this feature.';
    return (
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <span style={{ fontSize: 22, lineHeight: 1 }}>{icon}</span>
        <div>
          <strong style={{ display: 'block', marginBottom: 4 }}>{title}</strong>
          <span style={{ opacity: 0.8, fontSize: 14 }}>{text}</span>
        </div>
      </div>
    );
  }
  if (node.name === 'list') {
    const raw = typeof node.settings.items === 'string' ? node.settings.items : 'Item 1\nItem 2\nItem 3';
    const items = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const Tag = node.settings.list_type === 'ol' ? 'ol' : 'ul';
    return <Tag style={{ margin: 0, paddingLeft: 20 }}>{items.map((it, i) => <li key={i}>{it}</li>)}</Tag>;
  }
  if (node.name === 'image-gallery') {
    const raw = typeof node.settings.images === 'string' ? node.settings.images : '';
    const cols = typeof node.settings.columns === 'number' ? Math.max(1, Math.min(8, node.settings.columns)) : 3;
    const gap = typeof node.settings.gap === 'string' && node.settings.gap.trim() ? node.settings.gap.trim() : '12px';
    const urls = raw.split(/\r?\n/).map((l) => l.trim().split('|')[0]?.trim()).filter((u): u is string => Boolean(u));
    return urls.length > 0 ? (
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap }}>
        {urls.map((u, i) => <img key={i} src={u} alt="" style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 6 }} />)}
      </div>
    ) : previewMode ? null : (
      <div style={cardStyle}>
        <strong style={titleStyle}>Image Gallery</strong>
        <span style={hintStyle}>Add image URLs (one per line) in the Content tab.</span>
      </div>
    );
  }
  if (node.name === 'site-logo') {
    const src = typeof node.settings.src === 'string' ? node.settings.src.trim() : '';
    const text = typeof node.settings.text === 'string' && node.settings.text.trim() ? node.settings.text : 'Site Logo';
    return src ? <img src={src} alt={text} style={{ maxWidth: 160, height: 'auto', display: 'block' }} /> : <strong>{text}</strong>;
  }
  if (node.name === 'nav-menu') {
    return (
      <div style={{ display: 'flex', gap: 18, fontSize: 14, flexDirection: node.settings.direction === 'column' ? 'column' : 'row' }}>
        <span>Home</span><span>About</span><span>Services</span><span>Contact</span>
      </div>
    );
  }
  if (node.name === 'search') {
    const ph = typeof node.settings.placeholder === 'string' ? node.settings.placeholder : 'Search...';
    const btn = typeof node.settings.button_text === 'string' ? node.settings.button_text : 'Search';
    return (
      <div style={{ display: 'flex', gap: 8, width: '100%', pointerEvents: 'none' }}>
        <input readOnly placeholder={ph} style={{ flex: 1, padding: '8px 12px', border: '1px solid rgba(148,163,184,0.4)', borderRadius: 6 }} />
        <button type="button" style={{ padding: '8px 14px', borderRadius: 6, border: 0, background: '#2563eb', color: '#fff' }}>{btn}</button>
      </div>
    );
  }
  if (node.name === 'breadcrumbs') {
    const sep = typeof node.settings.separator === 'string' ? node.settings.separator : '/';
    const home = typeof node.settings.home_label === 'string' && node.settings.home_label ? node.settings.home_label : 'Home';
    return <span style={{ fontSize: 13, opacity: 0.78 }}>{home} {sep} Category {sep} Current Page</span>;
  }
  if (node.name === 'post-title') {
    return <span style={{ fontWeight: 700, fontSize: '1.5em' }}>Dynamic Post Title</span>;
  }
  if (node.name === 'post-content') {
    return (
      <div style={cardStyle}>
        <strong style={titleStyle}>Post Content (Dynamic)</strong>
        <span style={hintStyle}>The live WordPress post/page body renders here.</span>
      </div>
    );
  }
  if (node.name === 'post-excerpt') {
    return <p style={{ margin: 0, opacity: 0.8 }}>Short dynamic post excerpt preview will render here on the live site.</p>;
  }
  if (node.name === 'post-meta') {
    const sep = typeof node.settings.separator === 'string' ? node.settings.separator : '·';
    return <span style={{ fontSize: 13, opacity: 0.78 }}>Author {sep} Dec 27, 2026</span>;
  }
  if (node.name === 'pagination') {
    return <span style={{ fontSize: 13, display: 'inline-flex', gap: 6 }}><span>← Prev</span><span>1</span><span>2</span><span>Next →</span></span>;
  }
  if (node.name === 'back-to-top') {
    const text = typeof node.settings.text === 'string' && node.settings.text ? node.settings.text : '↑ Top';
    return <button type="button" style={{ padding: '8px 14px', borderRadius: 999, border: '1px solid rgba(148,163,184,0.4)', background: 'transparent' }}>{text}</button>;
  }
  if (node.name.startsWith('woo-')) {
    const wooLabels: Record<string, string> = {
      'woo-product-title': 'Woo Product Title (Dynamic)',
      'woo-product-price': '$99.00 (Dynamic Price)',
      'woo-product-add-to-cart': 'Add to Cart (Dynamic)',
      'woo-product-gallery': 'Woo Product Gallery',
      'woo-products': 'Woo Products Grid',
      'woo-cart': 'Woo Cart',
      'woo-checkout': 'Woo Checkout',
      'woo-account': 'Woo My Account',
    };
    return (
      <div style={cardStyle}>
        <strong style={titleStyle}>{wooLabels[node.name] ?? node.label ?? node.name}</strong>
        <span style={hintStyle}>Live WooCommerce content renders here on the frontend.</span>
      </div>
    );
  }
  return (
    <div style={cardStyle}>
      <strong style={titleStyle}>{node.label || node.name}</strong>
      <span style={hintStyle}>Select this element to configure it in the Content or Style tab.</span>
    </div>
  );
}
