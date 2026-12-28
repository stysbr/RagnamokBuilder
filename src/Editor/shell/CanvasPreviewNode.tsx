import { useEffect, useRef, useState, type DragEvent, type MouseEvent, type ReactNode } from 'react';
import { DragHandleDots2Icon } from '@radix-ui/react-icons';
import { computeDropPosition, NESTABLE_TYPES, type DropPosition } from '@shared/dnd';
import { readInheritedValue } from '@shared/styleTarget';
import type { ElementNode } from '@shared/element';
import { resolvePropValueInSettings } from '@shared/component';
import { sanitizeEditorHtml, stripStyleCloseTags } from '@shared/htmlSanitizer';
import {
  CLIENT_INLINE_TEXT_TYPES,
  getClientEditHint,
  isClientEditable,
} from '@shared/clientEditable';
import { insertDefaultElementTree } from '@shared/elementDefaults';
import { useEditorStore } from '../store/useEditorStore';
import { renderLeafContent } from './CanvasLeafRenderer';

const INLINE_EDITABLE_TYPES = new Set(['heading', 'text', 'button']);

function ComponentInstanceView({
  instanceId,
  componentId,
  propValues,
  slotChildren,
  stack,
}: {
  instanceId: string;
  componentId: string;
  propValues: Record<string, unknown>;
  slotChildren?: ReactNode;
  stack: string[];
}) {
  const components = useEditorStore((s) => s.components);
  if (stack.includes(componentId)) {
    return <div style={{ padding: '8px 12px', border: '1px dashed #f87171', borderRadius: 6, fontSize: 12 }}>Circular component: {componentId}</div>;
  }
  const master = components.find((c) => c.id === componentId);
  if (!master || master.elements.length === 0) {
    return <div style={{ padding: '8px 12px', border: '1px dashed #39ff66', borderRadius: 6, fontSize: 12 }}>Component: {componentId || 'unset'}</div>;
  }

  const defaults: Record<string, string> = {};
  if (Array.isArray(master.properties)) {
    for (const p of master.properties) {
      if (p.key && p.defaultValue) defaults[p.key] = p.defaultValue;
    }
  }

  const byId = new Map(master.elements.map((el) => [el.id, el]));
  const roots = master.elements.filter((el) => el.parent === '0' || !byId.has(el.parent));

  const renderSub = (raw: ElementNode, visited: Set<string> = new Set()): ReactNode => {
    if (visited.has(raw.id)) return null;
    const nextVisited = new Set(visited);
    nextVisited.add(raw.id);
    const resolved = resolvePropValueInSettings(raw.settings, propValues, defaults);
    const cls = [`rgmx-el-${raw.name}`, typeof resolved._cssClasses === 'string' ? resolved._cssClasses : ''].filter(Boolean).join(' ');
    const elId = typeof resolved._cssId === 'string' && resolved._cssId.trim() !== ''
      ? resolved._cssId.trim()
      : `${raw.id}-${instanceId}`;
    const nodeWithProps: ElementNode = { ...raw, settings: resolved };

    if (raw.name === 'slot') {
      return (
        <div key={raw.id} id={elId} data-rgmx-id={raw.id} className={cls} style={{ pointerEvents: 'auto' }}>
          {slotChildren ?? (raw.children.length > 0 ? raw.children.map((cid) => {
            const child = byId.get(cid);
            return child ? renderSub(child, nextVisited) : null;
          }) : null)}
        </div>
      );
    }

    return (
      <div key={raw.id} id={elId} data-rgmx-id={raw.id} className={cls} style={{ pointerEvents: 'none' }}>
        {raw.name === 'component' ? (
          <ComponentInstanceView
            instanceId={`${instanceId}-${raw.id}`}
            componentId={typeof resolved.component_id === 'string' ? resolved.component_id : ''}
            propValues={(resolved.props && typeof resolved.props === 'object' ? resolved.props : {}) as Record<string, unknown>}
            stack={[...stack, componentId]}
          />
        ) : raw.name === 'custom-html' || raw.name === 'code' ? (
          <div dangerouslySetInnerHTML={{ __html: sanitizeEditorHtml(typeof resolved.html === 'string' ? resolved.html : '') }} />
        ) : raw.children.length > 0 ? (
          raw.children.map((cid) => {
            const child = byId.get(cid);
            return child ? renderSub(child, nextVisited) : null;
          })
        ) : (
          renderLeafContent(nodeWithProps)
        )}
      </div>
    );
  };

  return <>{roots.map((r) => renderSub(r))}</>;
}

export function PreviewNode({
  id,
  onContextMenu,
}: {
  id: string;
  onContextMenu: (e: MouseEvent, id: string) => void;
}) {
  const node = useEditorStore((s) => s.elementsById[id]);
  const selectedId = useEditorStore((s) => s.selectedId);
  const showGridOverlay = useEditorStore((s) => s.showGridOverlay);
  const previewMode = useEditorStore((s) => s.previewMode);
  const clientMode = useEditorStore((s) => s.clientMode);
  const components = useEditorStore((s) => s.components);
  const setClientEditNodeId = useEditorStore((s) => s.setClientEditNodeId);
  const globalClasses = useEditorStore((s) => s.globalStyles.globalClasses);
  const breakpoints = useEditorStore((s) => s.globalStyles.breakpoints);
  const activeBreakpoint = useEditorStore((s) => s.activeBreakpoint);
  const selectElement = useEditorStore((s) => s.selectElement);
  const removeElement = useEditorStore((s) => s.removeElement);
  const moveElementTo = useEditorStore((s) => s.moveElementTo);
  const addElement = useEditorStore((s) => s.addElement);
  const updateElementSettings = useEditorStore((s) => s.updateElementSettings);
  const setFocusOverlayId = useEditorStore((s) => s.setFocusOverlayId);
  const [dropPos, setDropPos] = useState<DropPosition | null>(null);
  const [editingText, setEditingText] = useState(false);
  const editSpanRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (editingText && editSpanRef.current) {
      editSpanRef.current.focus();
      const doc = editSpanRef.current.ownerDocument;
      const sel = doc.getSelection();
      if (sel) {
        const range = doc.createRange();
        range.selectNodeContents(editSpanRef.current);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
  }, [editingText]);

  if (!node || node.settings._hidden) return null;

  const clientEditable = clientMode && isClientEditable(node, components);
  const isSelected = !previewMode && !clientMode && selectedId === node.id;
  const isNestable = NESTABLE_TYPES.has(node.name);
  const bp = breakpoints.find((b) => b.key === activeBreakpoint);
  const isBaseBp = !bp || bp.isBase;
  const appliedClassNames = typeof node.settings._cssClasses === 'string'
    ? node.settings._cssClasses.split(/\s+/).filter(Boolean)
    : [];
  const appliedClassSettings = globalClasses
    .filter((c) => appliedClassNames.includes(c.name) || (node.settings._cssGlobalClasses ?? []).includes(c.id))
    .map((c) => c.settings);
  const effectiveDisplay = readInheritedValue(node.settings, '_display', activeBreakpoint, isBaseBp, '', appliedClassSettings);
  const isGrid = !previewMode && !clientMode && effectiveDisplay === 'grid' && showGridOverlay;

  const onDragStart = (e: DragEvent) => {
    e.stopPropagation();
    e.dataTransfer.setData('application/x-rgmx-node', node.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setDropPos(computeDropPosition(e.clientY, rect.top, rect.height, isNestable));
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const pos = computeDropPosition(e.clientY, rect.top, rect.height, isNestable);
    setDropPos(null);

    const movedId = e.dataTransfer.getData('application/x-rgmx-node');
    if (movedId) {
      moveElementTo(movedId, node.id, pos);
      return;
    }

    const newType = e.dataTransfer.getData('application/x-rgmx-new-element');
    if (newType) {
      const parentId = pos === 'inside' ? node.id : node.parent;
      const rootId = insertDefaultElementTree(newType, newType, parentId, addElement);
      if (pos === 'before' || pos === 'after') {
        moveElementTo(rootId, node.id, pos);
      }
      selectElement(rootId);
    }
  };

  const handleClick = (e: MouseEvent) => {
    const anchor = (e.target as HTMLElement | null)?.closest('a');
    if (anchor) e.preventDefault();
    if (clientMode) {
      if (!clientEditable) return;
      e.stopPropagation();
      if (CLIENT_INLINE_TEXT_TYPES.has(node.name)) {
        setEditingText(true);
      } else {
        setClientEditNodeId(node.id);
      }
      return;
    }
    e.stopPropagation();
    selectElement(node.id);
  };

  const className = [
    `rgmx-el-${node.name}`,
    typeof node.settings._cssClasses === 'string' ? node.settings._cssClasses : '',
    isSelected ? 'rgmx-ed-selected' : '',
    clientEditable ? 'rgmx-client-editable' : '',
    isGrid ? 'rgmx-ed-grid-overlay' : '',
    dropPos ? `rgmx-ed-drop-${dropPos}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      id={typeof node.settings._cssId === 'string' && node.settings._cssId.trim() !== '' ? node.settings._cssId.trim() : node.id}
      data-rgmx-id={node.id}
      title={clientEditable ? getClientEditHint(node) : undefined}
      draggable={!clientMode && !editingText}
      onDragStart={clientMode ? undefined : onDragStart}
      onDragOver={clientMode ? undefined : onDragOver}
      onDragLeave={clientMode ? undefined : () => setDropPos(null)}
      onDrop={clientMode ? undefined : onDrop}
      className={className}
      onClick={handleClick}
      onDoubleClick={(e) => {
        if (!clientMode && !previewMode && INLINE_EDITABLE_TYPES.has(node.name)) {
          e.stopPropagation();
          setEditingText(true);
        }
      }}
      onContextMenu={(e) => {
        if (previewMode || clientMode) return;
        e.preventDefault();
        e.stopPropagation();
        selectElement(node.id);
        onContextMenu(e, node.id);
      }}
    >
      {isSelected && (
        <span className="rgmx-ed-floating-id">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><DragHandleDots2Icon width={11} height={11} aria-hidden /> #{node.id} · {node.name}</span>
          <button
            type="button"
            className="rgmx-ed-floating-del"
            title={`Delete ${node.label || node.name}`}
            aria-label={`Delete ${node.label || node.name}`}
            onClick={(e) => {
              e.stopPropagation();
              removeElement(node.id);
            }}
          >
            ×
          </button>
        </span>
      )}
      {editingText && INLINE_EDITABLE_TYPES.has(node.name) ? (
        <span
          ref={editSpanRef}
          contentEditable
          suppressContentEditableWarning
          style={{ outline: '1px dashed #39ff66', display: 'inline-block', minWidth: 20 }}
          onBlur={(e) => {
            updateElementSettings(node.id, { text: e.currentTarget.textContent ?? '' });
            setEditingText(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.blur();
            } else if (e.key === 'Escape') {
              setEditingText(false);
            }
          }}
        >
          {typeof node.settings.text === 'string' ? node.settings.text : ''}
        </span>
      ) : node.name === 'component' ? (
        <ComponentInstanceView
          instanceId={node.id}
          componentId={typeof node.settings.component_id === 'string' ? node.settings.component_id : typeof node.settings.componentId === 'string' ? node.settings.componentId : ''}
          propValues={(node.settings.props && typeof node.settings.props === 'object' ? node.settings.props : {}) as Record<string, unknown>}
          slotChildren={node.children.length > 0 ? node.children.map((cid) => <PreviewNode key={cid} id={cid} onContextMenu={onContextMenu} />) : undefined}
          stack={[]}
        />
      ) : node.name === 'custom-html' || node.name === 'code' ? (
        (() => {
          const html = typeof node.settings.html === 'string' ? node.settings.html : '';
          const css = node.name === 'code' && typeof node.settings.css === 'string' ? node.settings.css.trim() : '';
          if (!html.trim() && !css) {
            return previewMode ? null : (
              <div style={{ padding: '10px 12px', border: '1px dashed #64748b', borderRadius: 6, fontSize: 12, opacity: 0.7 }}>
                [{node.name === 'code' ? 'Code' : 'Custom HTML'}: paste markup in Content tab]
              </div>
            );
          }
          return (
            <>
              {css !== '' && <style>{stripStyleCloseTags(css)}</style>}
              <div dangerouslySetInnerHTML={{ __html: sanitizeEditorHtml(html) }} />
            </>
          );
        })()
      ) : node.children.length > 0 ? (
        node.children.map((childId) => <PreviewNode key={childId} id={childId} onContextMenu={onContextMenu} />)
      ) : (
        renderLeafContent(node, previewMode, {
          onFocusOverlay: (targetId) => {
            selectElement(targetId);
            setFocusOverlayId(targetId);
          },
          onAddStarter: (targetId) => {
            const uid = () => `rgmx_${Math.random().toString(16).slice(2, 8)}`;
            if (node.name === 'offcanvas') {
              addElement({ id: uid(), name: 'heading', parent: targetId, children: [], label: 'Heading', settings: { tag: 'h3', text: 'Menu' } }, targetId);
              addElement({ id: uid(), name: 'nav-menu', parent: targetId, children: [], label: 'Nav Menu', settings: { direction: 'column' } }, targetId);
              addElement({ id: uid(), name: 'button', parent: targetId, children: [], label: 'Button', settings: { text: 'Close', href: '#' } }, targetId);
              setFocusOverlayId(targetId);
            } else if (node.name === 'dropdown') {
              addElement({ id: uid(), name: 'text-link', parent: targetId, children: [], label: 'Link 1', settings: { text: 'Overview', href: '#' } }, targetId);
              addElement({ id: uid(), name: 'text-link', parent: targetId, children: [], label: 'Link 2', settings: { text: 'Features', href: '#' } }, targetId);
              addElement({ id: uid(), name: 'text-link', parent: targetId, children: [], label: 'Link 3', settings: { text: 'Pricing', href: '#' } }, targetId);
              setFocusOverlayId(targetId);
            }
          },
        })
      )}
    </div>
  );
}
