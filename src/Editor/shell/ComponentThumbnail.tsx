import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { compilePreviewStylesheet } from '@shared/cssCompiler';
import type { ReusableComponent } from '@shared/component';
import type { ElementNode } from '@shared/element';
import { sanitizeEditorHtml, stripStyleCloseTags } from '@shared/htmlSanitizer';
import { useEditorStore } from '../store/useEditorStore';
import { renderLeafContent } from './CanvasLeafRenderer';

const THUMB_BASE_CSS = `
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 16px;
    background: transparent;
    color: #f4f6f4;
    font-family: Inter, system-ui, -apple-system, sans-serif;
    overflow: hidden;
  }
  .rgmx-cmp-thumb-root { width: 100%; }
`;

function renderThumbNode(id: string, byId: Record<string, ElementNode>, visited: Set<string> = new Set()) {
  if (visited.has(id)) return null;
  const node = byId[id];
  if (!node || node.settings._hidden) return null;
  const nextVisited = new Set(visited);
  nextVisited.add(id);
  const cls = [
    `rgmx-el-${node.name}`,
    typeof node.settings._cssClasses === 'string' ? node.settings._cssClasses : '',
  ].filter(Boolean).join(' ');

  return (
    <div key={node.id} data-rgmx-id={node.id} className={cls}>
      {node.name === 'custom-html' || node.name === 'code' ? (
        <div dangerouslySetInnerHTML={{ __html: sanitizeEditorHtml(typeof node.settings.html === 'string' ? node.settings.html : '') }} />
      ) : node.children.length > 0 ? (
        node.children.map((cid) => renderThumbNode(cid, byId, nextVisited))
      ) : (
        renderLeafContent(node, true)
      )}
    </div>
  );
}

export function ComponentThumbnail({ component }: { component: ReusableComponent }) {
  const globalStyles = useEditorStore((s) => s.globalStyles);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [iframeHead, setIframeHead] = useState<HTMLHeadElement | null>(null);
  const [iframeBody, setIframeBody] = useState<HTMLElement | null>(null);

  const { byId, rootIds, css } = useMemo(() => {
    const map: Record<string, ElementNode> = {};
    const roots: string[] = [];
    for (const el of component.elements) {
      map[el.id] = el;
      if (!el.parent || el.parent === '0') roots.push(el.id);
    }
    const scopedEls = component.elements.map((el) => ({
      ...el,
      settings: { ...el.settings, _useDataIdSelector: true },
    }));
    return {
      byId: map,
      rootIds: roots,
      css: compilePreviewStylesheet(scopedEls, globalStyles),
    };
  }, [component.elements, globalStyles]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const sync = () => {
      const doc = iframe.contentDocument;
      if (doc?.head && doc?.body) {
        setIframeHead(doc.head);
        setIframeBody(doc.body);
      }
    };
    if (iframe.contentDocument?.readyState === 'complete') sync();
    iframe.addEventListener('load', sync);
    return () => iframe.removeEventListener('load', sync);
  }, []);

  return (
    <div className="rgmx-cmp-thumb" aria-hidden="true">
      <iframe
        ref={iframeRef}
        title={`Preview ${component.name}`}
        sandbox="allow-same-origin"
        srcDoc="<!doctype html><html><head><meta charset='utf-8'></head><body></body></html>"
        className="rgmx-cmp-thumb__frame"
        tabIndex={-1}
      />
      {iframeHead && createPortal(
        <>
          <style>{THUMB_BASE_CSS}</style>
          <style>{stripStyleCloseTags(css)}</style>
        </>,
        iframeHead,
      )}
      {iframeBody && createPortal(
        <div className="rgmx-cmp-thumb-root">
          {rootIds.map((id) => renderThumbNode(id, byId))}
        </div>,
        iframeBody,
      )}
    </div>
  );
}
