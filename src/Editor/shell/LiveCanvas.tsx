import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { ArchiveIcon, ColumnsIcon, PlusIcon, QuestionMarkCircledIcon } from '@radix-ui/react-icons';
import { compilePreviewStylesheet } from '@shared/cssCompiler';
import { buildGoogleFontsCssUrl } from '@shared/googleFonts';
import { stripStyleCloseTags } from '@shared/htmlSanitizer';
import { useEditorStore } from '../store/useEditorStore';
import { useCanvasMotionPreview } from './useCanvasMotionPreview';
import { CanvasContextMenu, type CanvasMenuState } from './CanvasContextMenu';
import { PreviewNode } from './CanvasPreviewNode';

const CANVAS_BASE_CSS = `
  *, *::before, *::after { box-sizing: border-box; }
  @supports not selector(::-webkit-scrollbar) {
    *, *::before, *::after { scrollbar-width: thin; scrollbar-color: rgba(148, 163, 184, 0.28) transparent; }
  }
  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.28); border-radius: 999px; }
  ::-webkit-scrollbar-thumb:hover { background: rgba(57, 255, 102, 0.6); }
  ::-webkit-scrollbar-corner { background: transparent; }
  html, body { margin: 0; padding: 0; min-height: 100%; background: #ffffff; color: #0f172a; font-family: system-ui, -apple-system, sans-serif; }
  .rgm-ed-canvas { min-height: 100vh; }
  .rgm-ed-selected { outline: 2px solid #39ff66 !important; outline-offset: -1px; position: relative; }
  .rgm-client-editable { cursor: pointer !important; transition: outline-color .14s ease, outline-offset .14s ease; }
  .rgm-client-editable:hover { outline: 2px dashed rgba(57, 255, 102, 0.85) !important; outline-offset: 2px; }
  .rgm-focus-stage { min-height: 100vh; padding: 36px 24px; display: flex; align-items: center; justify-content: center; background: repeating-linear-gradient(45deg, rgba(15,23,42,.04) 0 12px, rgba(15,23,42,.08) 12px 24px), #181c22; }
  .rgm-focus-stage.is-offcanvas { justify-content: flex-end; align-items: stretch; padding: 0; }
  .rgm-focus-stage > .rgm-el-offcanvas { display: flex !important; flex-direction: column; position: relative !important; inset: auto !important; transform: none !important; opacity: 1 !important; visibility: visible !important; min-height: 100vh; width: min(420px, 100%); background: #ffffff; box-shadow: -16px 0 40px rgba(0,0,0,.35); }
  .rgm-focus-stage > .rgm-el-dropdown, .rgm-focus-stage > .rgm-el-toggle { display: block !important; opacity: 1 !important; visibility: visible !important; max-width: min(640px, 100%); width: 100%; background: #ffffff; padding: 20px; border-radius: 10px; box-shadow: 0 24px 60px rgba(0,0,0,.35); }
  .rgm-focus-stage > .rgm-el-dropdown > [data-rgm-dropdown-menu], .rgm-focus-stage > .rgm-el-dropdown > div { display: block !important; position: relative !important; opacity: 1 !important; visibility: visible !important; transform: none !important; }
  .rgm-ed-floating-id { position: absolute; top: -21px; left: 0; z-index: 50; display: inline-flex; align-items: center; gap: 5px; background: #39ff66; color: #07130a; font: 700 10px/1.4 ui-monospace, monospace; padding: 2px 4px 2px 6px; border-radius: 3px 3px 0 0; pointer-events: auto; white-space: nowrap; }
  .rgm-ed-floating-del { width: 15px; height: 15px; padding: 0; border: none; border-radius: 2px; background: rgba(7, 19, 10, 0.16); color: #07130a; font-size: 12px; font-weight: 700; line-height: 1; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
  .rgm-ed-floating-del:hover { background: #ef4444; color: #fff; }
  .rgm-ed-grid-overlay { background-image: linear-gradient(to right, rgba(57,255,102,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(57,255,102,0.14) 1px, transparent 1px); background-size: 24px 24px; }
  .rgm-ed-drop-before { box-shadow: inset 0 3px 0 #39ff66 !important; }
  .rgm-ed-drop-after { box-shadow: inset 0 -3px 0 #39ff66 !important; }
  .rgm-ed-drop-inside { outline: 2px dashed #39ff66 !important; outline-offset: -2px; }
  .rgm-ed-canvas-empty { padding: 72px 24px 48px; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 12px; text-align: center; color: #334155; font-size: 13px; }
  .rgm-empty-actions { display: inline-flex; align-items: center; gap: 8px; }
  .rgm-empty-btn { position: relative; width: 38px; height: 38px; border-radius: 5px; border: 1px solid #e2e8f0; background: #f1f5f9; color: #1e293b; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: background .14s ease, border-color .14s ease, color .14s ease, transform .14s ease; }
  .rgm-empty-btn svg { width: 16px; height: 16px; }
  .rgm-empty-btn:hover { background: #39ff66; border-color: #22c55e; color: #07130a; transform: translateY(-1px); }
  .rgm-empty-btn::after { content: attr(data-label); position: absolute; bottom: calc(100% + 9px); left: 50%; transform: translateX(-50%) translateY(4px); padding: 4px 9px; border-radius: 5px; background: #181c22; color: #f8fafc; font-size: 11px; font-weight: 600; white-space: nowrap; opacity: 0; pointer-events: none; transition: opacity .12s ease, transform .12s ease; box-shadow: 0 8px 20px rgba(15, 23, 42, 0.25); }
  .rgm-empty-btn::before { content: ""; position: absolute; bottom: calc(100% + 3px); left: 50%; transform: translateX(-50%); border: 5px solid transparent; border-top-color: #181c22; opacity: 0; pointer-events: none; transition: opacity .12s ease; }
  .rgm-empty-btn:hover::after, .rgm-empty-btn:focus-visible::after { opacity: 1; transform: translateX(-50%) translateY(0); }
  .rgm-empty-btn:hover::before, .rgm-empty-btn:focus-visible::before { opacity: 1; }
  .rgm-empty-hint { margin: 0; font-size: 13px; color: #475569; }
  .rgm-empty-guide { max-width: 460px; text-align: left; padding: 14px 16px; border-radius: 8px; border: 1px solid #cbd5e1; background: #f8fafc; color: #1e293b; font-size: 12.5px; line-height: 1.6; box-shadow: 0 8px 24px rgba(15, 23, 42, 0.08); }
  .rgm-empty-guide strong { display: block; margin-bottom: 6px; color: #0f172a; font-size: 13px; }
  .rgm-empty-guide code { padding: 1px 5px; border-radius: 4px; background: #e2e8f0; color: #0f172a; font-size: 11.5px; }
  .rgm-el-form { display: flex; flex-direction: column; gap: 14px; width: 100%; }
  .rgm-el-form-field-group { display: flex; gap: 12px; flex-wrap: wrap; width: 100%; }
  .rgm-el-form-field-group > .rgm-el-form-input, .rgm-el-form-field-group > .rgm-el-form-select, .rgm-el-form-field-group > .rgm-el-form-textarea { flex: 1; min-width: 160px; }
  .rgm-field { display: flex; flex-direction: column; gap: 6px; width: 100%; }
  .rgm-field-label { font-size: 13px; font-weight: 600; }
  .rgm-field-req { color: #ef4444; }
  .rgm-field-control { width: 100%; padding: 9px 12px; border: 1px solid rgba(148,163,184,0.38); border-radius: 8px; background: rgba(15,23,42,0.06); color: inherit; font: inherit; }
  .rgm-field-check { display: inline-flex; align-items: center; gap: 8px; font-size: 13.5px; }
  .rgm-field-radio-list { display: flex; flex-direction: column; gap: 6px; }
  .rgm-form-submit { padding: 11px 20px; border: none; border-radius: 8px; background: #2563eb; color: #fff; font: inherit; font-weight: 600; cursor: pointer; align-self: flex-start; }
  a { cursor: default; }
`;

export function LiveCanvas({
  onSaveAsComponent,
  onOpenTemplates,
  onExportLibrary,
  onNotify,
}: {
  onSaveAsComponent?: (elementId: string) => void;
  onOpenTemplates?: () => void;
  onExportLibrary?: (elementId: string) => void;
  onNotify?: (kind: 'ok' | 'error', text: string) => void;
} = {}) {
  const rootIds = useEditorStore((s) => s.rootIds);
  const elementsById = useEditorStore((s) => s.elementsById);
  const components = useEditorStore((s) => s.components);
  const globalStyles = useEditorStore((s) => s.globalStyles);
  const activeBreakpoint = useEditorStore((s) => s.activeBreakpoint);
  const focusOverlayId = useEditorStore((s) => s.focusOverlayId);
  const focusedNode = focusOverlayId ? elementsById[focusOverlayId] ?? null : null;
  const clientMode = useEditorStore((s) => s.clientMode);
  const appendElements = useEditorStore((s) => s.appendElements);
  const selectElement = useEditorStore((s) => s.selectElement);
  const setActiveTab = useEditorStore((s) => s.setActiveTab);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [iframeBody, setIframeBody] = useState<HTMLElement | null>(null);
  const [iframeHead, setIframeHead] = useState<HTMLHeadElement | null>(null);
  const [ctxMenu, setCtxMenu] = useState<CanvasMenuState | null>(null);
  const [showLayoutGuide, setShowLayoutGuide] = useState(false);

  const insertStarterSection = (columns = 1) => {
    const uid = () => `rgm_${Math.random().toString(16).slice(2, 8)}`;
    const secId = uid();
    const conId = uid();
    const childrenIds: string[] = [];
    const nodes = [
      { id: secId, name: 'section', parent: '0', children: [conId], label: 'Section', settings: { _padding: { top: '4rem', bottom: '4rem' } } },
      {
        id: conId,
        name: 'container',
        parent: secId,
        children: childrenIds,
        label: 'Container',
        settings: columns > 1
          ? { _display: 'grid', _gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, _gap: '1.5rem' }
          : { _display: 'flex', _direction: 'column', _gap: '1rem' },
      },
    ];
    for (let i = 0; i < columns; i += 1) {
      const blkId = uid();
      childrenIds.push(blkId);
      nodes.push({ id: blkId, name: 'block', parent: conId, children: [], label: `Column ${i + 1}`, settings: { _display: 'flex', _direction: 'column', _gap: '0.75rem' } });
    }
    appendElements(nodes);
    selectElement(columns > 1 ? conId : secId);
    setActiveTab('elements');
    setShowLayoutGuide(false);
  };

  const handleOpenMenu = (e: MouseEvent, elementId: string) => {
    const rect = iframeRef.current?.getBoundingClientRect();
    setCtxMenu({
      elementId,
      x: (rect?.left ?? 0) + e.clientX,
      y: (rect?.top ?? 0) + e.clientY,
    });
  };

  useCanvasMotionPreview(iframeRef);

  const bp = globalStyles.breakpoints.find((b) => b.key === activeBreakpoint);
  const frameWidth = bp && !bp.isBase ? `${bp.width}px` : '100%';

  const googleFontsUrl = useMemo(() => buildGoogleFontsCssUrl(globalStyles.fonts ?? []), [globalStyles.fonts]);
  const previewCss = useMemo(() => {
    const compElements = components.flatMap((c) =>
      c.elements.map((el) => ({ ...el, settings: { ...el.settings, _useDataIdSelector: true } })),
    );
    return compilePreviewStylesheet([...compElements, ...Object.values(elementsById)], globalStyles);
  }, [elementsById, components, globalStyles]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    let boundDoc: Document | null = null;
    const onIframeClick = () => setCtxMenu(null);
    const onIframeKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const target = e.target as HTMLElement | null;
      const isEditable = Boolean(target?.isContentEditable) || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName ?? '');
      const key = e.key.toLowerCase();
      if (e.key === 'Escape') {
        setCtxMenu(null);
        if (!isEditable) {
          window.dispatchEvent(new KeyboardEvent('keydown', { key: e.key, bubbles: true }));
        }
        return;
      }
      if (mod && (key === 's' || key === 'k' || (!isEditable && key === 'z') || (e.shiftKey && key === 'p'))) {
        e.preventDefault();
        window.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: e.key,
            ctrlKey: e.ctrlKey,
            metaKey: e.metaKey,
            shiftKey: e.shiftKey,
            altKey: e.altKey,
            bubbles: true,
          }),
        );
      }
    };
    const attachDocListeners = (doc: Document) => {
      if (boundDoc === doc) return;
      if (boundDoc) {
        boundDoc.removeEventListener('click', onIframeClick);
        boundDoc.removeEventListener('keydown', onIframeKeyDown);
      }
      boundDoc = doc;
      doc.addEventListener('click', onIframeClick);
      doc.addEventListener('keydown', onIframeKeyDown);
    };
    const syncMount = () => {
      const doc = iframe.contentDocument;
      if (!doc || !doc.body || !doc.head) return;
      setIframeHead(doc.head);
      setIframeBody(doc.body);
      attachDocListeners(doc);
    };
    if (iframe.contentDocument?.readyState === 'complete') {
      syncMount();
    }
    iframe.addEventListener('load', syncMount);
    return () => {
      iframe.removeEventListener('load', syncMount);
      if (boundDoc) {
        boundDoc.removeEventListener('click', onIframeClick);
        boundDoc.removeEventListener('keydown', onIframeKeyDown);
      }
    };
  }, []);

  return (
    <main className="rgm-ed-canvas-wrap" style={{ display: 'flex', justifyContent: 'center', overflow: 'auto' }}>
      {/* Intentionally unsandboxed so WebKit/Safari dispatches click, drag, and contentEditable events into the React portal; all raw HTML/SVG is DOMPurify-sanitized and <style> closing tags are stripped. */}
      <iframe
        ref={iframeRef}
        title="Ragnamok Live Canvas"
        srcDoc="<!doctype html><html><head><meta charset='utf-8'></head><body></body></html>"
        style={{
          width: frameWidth,
          maxWidth: '100%',
          height: '100%',
          minHeight: 'calc(100vh - 96px)',
          border: bp && !bp.isBase ? '1px solid #3b4252' : '0',
          borderRadius: bp && !bp.isBase ? 8 : 0,
          background: '#ffffff',
          transition: 'width 180ms ease',
        }}
      />
      {iframeHead && createPortal(
        <>
          {googleFontsUrl && <link rel="stylesheet" href={googleFontsUrl} data-rgm-google-fonts="1" />}
          <style data-rgm-canvas-base>{CANVAS_BASE_CSS}</style>
          <style data-rgm-live-css>{stripStyleCloseTags(previewCss)}</style>
        </>,
        iframeHead,
      )}
      {iframeBody && createPortal(
        focusedNode ? (
          <div className={`rgm-ed-canvas rgm-focus-stage ${focusedNode.name === 'offcanvas' ? 'is-offcanvas' : ''}`}>
            <PreviewNode key={focusedNode.id} id={focusedNode.id} onContextMenu={handleOpenMenu} />
          </div>
        ) : (
        <div className="rgm-ed-canvas">
          {rootIds.length === 0 ? (
            <div className="rgm-ed-canvas-empty">
              <div className="rgm-empty-actions" role="toolbar" aria-label="Start building">
                <button
                  type="button"
                  className="rgm-empty-btn"
                  data-label="Add section"
                  aria-label="Add section"
                  onClick={() => insertStarterSection(1)}
                >
                  <PlusIcon width={18} height={18} aria-hidden />
                </button>
                <button
                  type="button"
                  className="rgm-empty-btn"
                  data-label="Add 3-column layout"
                  aria-label="Add 3-column layout"
                  onClick={() => insertStarterSection(3)}
                >
                  <ColumnsIcon width={18} height={18} aria-hidden />
                </button>
                <button
                  type="button"
                  className="rgm-empty-btn"
                  data-label="Insert template"
                  aria-label="Insert template"
                  onClick={() => onOpenTemplates?.()}
                >
                  <ArchiveIcon width={18} height={18} aria-hidden />
                </button>
                <button
                  type="button"
                  className="rgm-empty-btn"
                  data-label="Understanding the layout"
                  aria-label="Understanding the layout"
                  onClick={() => setShowLayoutGuide((v) => !v)}
                >
                  <QuestionMarkCircledIcon width={18} height={18} aria-hidden />
                </button>
              </div>
              <p className="rgm-empty-hint">
                {clientMode
                  ? 'Click on any element to add it to your canvas.'
                  : 'Blank canvas. Add a section before it stares back.'}
              </p>
              {showLayoutGuide && (
                <div className="rgm-empty-guide">
                  <strong>Understanding the layout</strong>
                  Use <code>Section</code> for full-width bands, <code>Container</code> to constrain width, and <code>Block</code> / widgets inside. Right-click any element to copy its <code>#rgm_id</code>, duplicate, open Hover Studio, or paste JSON snippets.
                </div>
              )}
            </div>
          ) : (
            rootIds.map((id) => <PreviewNode key={id} id={id} onContextMenu={handleOpenMenu} />)
          )}
        </div>
        ),
        iframeBody,
      )}
      <CanvasContextMenu
        menu={ctxMenu}
        onClose={() => setCtxMenu(null)}
        onSaveAsComponent={(id) => onSaveAsComponent?.(id)}
        onExportLibrary={onExportLibrary}
        onNotify={onNotify}
      />
    </main>
  );
}
