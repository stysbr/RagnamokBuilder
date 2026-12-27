import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { compilePreviewStylesheet } from '@shared/cssCompiler';
import { buildGoogleFontsCssUrl } from '@shared/googleFonts';
import { stripStyleCloseTags } from '@shared/htmlSanitizer';
import type { GlobalStylesState } from '@shared/style';

const SPECIMEN_BASE_CSS = `
  *, *::before, *::after { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #0f1116; color: #e6e8ec; font-family: system-ui, -apple-system, sans-serif; }
  .rgm-gs-specimen { padding: 16px; display: flex; flex-direction: column; gap: 18px; }
  .rgm-gs-spec-block { background: #161920; border: 1px solid #262b35; border-radius: 8px; padding: 14px; }
  .rgm-gs-spec-label { font-size: 10px; font-weight: 700; letter-spacing: .08em; color: #8c93a3; margin-bottom: 10px; }
  .rgm-gs-swatch-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 8px; }
  .rgm-gs-swatch-card { background: #0c0e12; border: 1px solid #262b35; border-radius: 6px; padding: 8px; display: flex; flex-direction: column; gap: 4px; font-size: 11px; }
  .rgm-gs-swatch-chip { height: 32px; border-radius: 4px; border: 1px solid rgba(255,255,255,.08); }
  .rgm-gs-token-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .rgm-gs-token-pill { display: inline-flex; align-items: center; gap: 5px; background: #0c0e12; border: 1px solid #262b35; border-radius: 999px; padding: 3px 8px; font-size: 10.5px; }
  .rgm-gs-dot { width: 10px; height: 10px; border-radius: 999px; display: inline-block; }
  .rgm-gs-class-preview-list { display: flex; flex-direction: column; gap: 10px; }
  .rgm-gs-class-sample { display: flex; flex-direction: column; gap: 4px; }
  .rgm-gs-spec-cls { font: 600 10px/1.2 ui-monospace, monospace; color: #8c93a3; }
  code { font-family: ui-monospace, monospace; }
  small { color: #8c93a3; }
`;

export function StyleGuidePreview({ styles }: { styles: GlobalStylesState }) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [iframeHead, setIframeHead] = useState<HTMLHeadElement | null>(null);
  const [iframeBody, setIframeBody] = useState<HTMLElement | null>(null);

  const googleFontsUrl = useMemo(() => buildGoogleFontsCssUrl(styles.fonts ?? []), [styles.fonts]);
  const compiledCss = useMemo(() => {
    const raw = compilePreviewStylesheet([], styles);
    return raw.replaceAll('.rgm-ed-canvas', '.rgm-gs-specimen');
  }, [styles]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const sync = () => {
      const doc = iframe.contentDocument;
      if (!doc?.head || !doc.body) return;
      setIframeHead(doc.head);
      setIframeBody(doc.body);
    };
    if (iframe.contentDocument?.readyState === 'complete') sync();
    iframe.addEventListener('load', sync);
    return () => iframe.removeEventListener('load', sync);
  }, []);

  const swatches = styles.palettes.flatMap((p) => (Array.isArray(p.colors) ? p.colors : []));

  return (
    <aside className="rgm-gs-preview" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="rgm-gs-preview__bar">
        <strong>Live Style Guide Preview</strong>
        <span>Isolated iframe · auto-updates</span>
      </div>
      <iframe
        ref={iframeRef}
        title="Ragnamok Style Guide Specimen"
        sandbox="allow-same-origin"
        srcDoc="<!doctype html><html><head><meta charset='utf-8'></head><body></body></html>"
        style={{ width: '100%', flex: 1, minHeight: 420, border: 0, background: '#0f1116' }}
      />
      {iframeHead && createPortal(
        <>
          {googleFontsUrl && <link rel="stylesheet" href={googleFontsUrl} data-rgm-google-fonts="1" />}
          <style data-rgm-specimen-base>{SPECIMEN_BASE_CSS}</style>
          <style data-rgm-specimen-live>{stripStyleCloseTags(compiledCss)}</style>
        </>,
        iframeHead,
      )}
      {iframeBody && createPortal(
        <div className="rgm-gs-specimen">
          <div className="rgm-gs-spec-block">
            <div className="rgm-gs-spec-label">COLOR PALETTES ({swatches.length})</div>
            <div className="rgm-gs-swatch-grid">
              {swatches.map((sw, i) => {
                const raw = typeof sw.raw === 'string' ? sw.raw : typeof (sw as { value?: string }).value === 'string' ? (sw as { value?: string }).value! : '';
                return (
                  <div key={`${sw.id}-${i}`} className="rgm-gs-swatch-card">
                    <div className="rgm-gs-swatch-chip" style={{ background: raw }} />
                    <strong>{sw.name}</strong>
                    <code>{raw}</code>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rgm-gs-spec-block">
            <div className="rgm-gs-spec-label">CSS TOKENS ({styles.variables.length})</div>
            <div className="rgm-gs-token-chips">
              {styles.variables.map((v) => (
                <span key={v.name} className="rgm-gs-token-pill">
                  {v.category === 'color' && <span className="rgm-gs-dot" style={{ background: v.value }} />}
                  <code>{v.name}</code>
                  <small>{v.value}</small>
                </span>
              ))}
            </div>
          </div>

          <div className="rgm-gs-spec-block">
            <div className="rgm-gs-spec-label">TYPOGRAPHY &amp; LINKS</div>
            <h1 className="rgm-el-heading" style={{ margin: '0 0 8px' }}>Heading H1 Specimen</h1>
            <h2 className="rgm-el-heading" style={{ margin: '0 0 8px' }}>Heading H2 Specimen</h2>
            <p style={{ margin: '0 0 8px' }}>
              Body paragraph preview using your active Theme Styles and <a href="#preview" onClick={(e) => e.preventDefault()}>Global Link style</a>.
            </p>
          </div>

          <div className="rgm-gs-spec-block">
            <div className="rgm-gs-spec-label">GLOBAL CLASSES ({styles.globalClasses.length})</div>
            <div className="rgm-gs-class-preview-list">
              {styles.globalClasses.map((cls) => (
                <div key={cls.id} className="rgm-gs-class-sample">
                  <span className="rgm-gs-spec-cls">.{cls.name}</span>
                  <div className={cls.name}>Sample .{cls.name}</div>
                </div>
              ))}
            </div>
          </div>
        </div>,
        iframeBody,
      )}
    </aside>
  );
}
