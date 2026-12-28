import { useEffect, useState } from 'react';
import { exportElementSnippet, parseSnippetJson, remapSnippetForInsert } from '@shared/snippet';
import { useEditorStore } from '../store/useEditorStore';

export interface CanvasMenuState {
  elementId: string;
  x: number;
  y: number;
}

interface CanvasContextMenuProps {
  menu: CanvasMenuState | null;
  onClose: () => void;
  onSaveAsComponent: (elementId: string) => void;
  onExportLibrary?: (elementId: string) => void;
  onNotify?: (kind: 'ok' | 'error', text: string) => void;
}

export function CanvasContextMenu({ menu, onClose, onSaveAsComponent, onExportLibrary, onNotify }: CanvasContextMenuProps) {
  const duplicateElement = useEditorStore((s) => s.duplicateElement);
  const moveElementStep = useEditorStore((s) => s.moveElementStep);
  const copyElementStyles = useEditorStore((s) => s.copyElementStyles);
  const pasteElementStyles = useEditorStore((s) => s.pasteElementStyles);
  const hasClipboard = useEditorStore((s) => s.styleClipboard !== null);
  const wrapInContainer = useEditorStore((s) => s.wrapInContainer);
  const toggleHidden = useEditorStore((s) => s.toggleHidden);
  const removeElement = useEditorStore((s) => s.removeElement);
  const setInspectorTab = useEditorStore((s) => s.setInspectorTab);
  const selectElement = useEditorStore((s) => s.selectElement);
  const setStateStudioId = useEditorStore((s) => s.setStateStudioId);
  const setFocusOverlayId = useEditorStore((s) => s.setFocusOverlayId);
  const setActivePseudo = useEditorStore((s) => s.setActivePseudo);
  const appendElements = useEditorStore((s) => s.appendElements);
  const upsertGlobalClass = useEditorStore((s) => s.upsertGlobalClass);
  const upsertCssVariable = useEditorStore((s) => s.upsertCssVariable);
  const setTimelines = useEditorStore((s) => s.setTimelines);
  const editingComponentId = useEditorStore((s) => s.editingComponentId);
  const node = useEditorStore((s) => (menu ? s.elementsById[menu.elementId] : undefined));
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const close = () => onClose();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  if (!mounted || !menu || !node) return null;

  const act = (fn: () => void) => {
    fn();
    onClose();
  };

  const jumpTab = (tab: 'content' | 'style' | 'motion' | 'ai') => {
    selectElement(node.id);
    setInspectorTab(tab);
  };

  const handleCopyId = async () => {
    const text = `#${node.id} (${node.name})`;
    try {
      await navigator.clipboard.writeText(text);
      onNotify?.('ok', `Copied AI context: ${text}`);
    } catch {
      onNotify?.('error', `Clipboard blocked — ID: #${node.id}`);
    }
  };

  const handleCopySnippet = async () => {
    const st = useEditorStore.getState();
    const snippet = exportElementSnippet(st.elementsById, node.id, st.globalStyles, st.timelines);
    if (!snippet) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(snippet, null, 2));
      onNotify?.(
        'ok',
        `Copied snippet (${snippet.elements.length} el, ${snippet.globalClasses.length} class, ${snippet.variables.length} var).`,
      );
    } catch {
      onNotify?.('error', 'Clipboard write blocked by browser.');
    }
  };

  const handlePasteSnippet = async () => {
    try {
      const raw = await navigator.clipboard.readText();
      const parsed = parseSnippetJson(raw);
      if (!parsed) {
        onNotify?.('error', 'Clipboard does not contain a valid Ragnamox snippet JSON.');
        return;
      }
      const st = useEditorStore.getState();
      const existingClassNames = new Set(st.globalStyles.globalClasses.map((c) => c.name));
      for (const cls of parsed.globalClasses) {
        if (cls.name && !existingClassNames.has(cls.name)) {
          upsertGlobalClass(cls);
        }
      }
      const existingVarNames = new Set(st.globalStyles.variables.map((v) => v.name));
      for (const v of parsed.variables) {
        if (v.name && !existingVarNames.has(v.name)) {
          upsertCssVariable(v);
        }
      }
      const { elements, timelines } = remapSnippetForInsert(parsed);
      appendElements(elements);
      if (timelines.length > 0) {
        setTimelines([...useEditorStore.getState().timelines, ...timelines]);
      }
      onNotify?.('ok', `Pasted ${elements.length} element(s) with fresh IDs.`);
    } catch {
      onNotify?.('error', 'Clipboard read blocked by browser.');
    }
  };

  const top = Math.max(8, Math.min(menu.y, window.innerHeight - 380));
  const left = Math.max(8, Math.min(menu.x, window.innerWidth - 236));

  return (
    <div
      className="rgmx-ctx-menu"
      style={{ top, left }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="rgmx-ctx-menu__head">
        <span>{node.label || node.name}</span>
        <code>#{node.id}</code>
      </div>

      <div className="rgmx-ctx-menu__quick">
        <button type="button" onClick={() => act(() => jumpTab('content'))}>Content</button>
        <button type="button" onClick={() => act(() => jumpTab('style'))}>Style</button>
        <button type="button" onClick={() => act(() => jumpTab('motion'))}>Motion</button>
        <button type="button" onClick={() => act(() => jumpTab('ai'))}>AI</button>
      </div>

      <button
        type="button"
        className="rgmx-ctx-menu__studio"
        onClick={() => act(() => {
          selectElement(node.id);
          setInspectorTab('style');
          setActivePseudo(':hover');
          setStateStudioId(node.id);
        })}
      >
        <span>States Studio (Side-by-Side)</span><small>:hover</small>
      </button>
      {['offcanvas', 'dropdown', 'toggle'].includes(node.name) && (
        <button
          type="button"
          className="rgmx-ctx-menu__studio"
          onClick={() => act(() => {
            selectElement(node.id);
            setFocusOverlayId(node.id);
          })}
        >
          <span>Edit in Focus View</span><small>isolated</small>
        </button>
      )}

      <div className="rgmx-ctx-menu__sep" />
      <button type="button" onClick={() => act(() => duplicateElement(node.id))}>
        <span>Duplicate</span><small>clone</small>
      </button>
      <button type="button" onClick={() => act(() => moveElementStep(node.id, 'up'))}>
        <span>Move Up</span><small>↑</small>
      </button>
      <button type="button" onClick={() => act(() => moveElementStep(node.id, 'down'))}>
        <span>Move Down</span><small>↓</small>
      </button>
      <button type="button" onClick={() => act(() => wrapInContainer(node.id))}>
        <span>Wrap in Container</span>
      </button>

      <div className="rgmx-ctx-menu__sep" />
      <button type="button" onClick={() => act(() => void handleCopyId())}>
        <span>Copy #ID for AI</span><small>#{node.id}</small>
      </button>
      <button type="button" onClick={() => act(() => copyElementStyles(node.id))}>
        <span>Copy Style</span>
      </button>
      <button type="button" disabled={!hasClipboard} onClick={() => act(() => pasteElementStyles(node.id))}>
        <span>Paste Style</span>
      </button>
      <button type="button" onClick={() => act(() => void handleCopySnippet())}>
        <span>Copy Snippet (JSON)</span><small>library</small>
      </button>
      <button type="button" onClick={() => act(() => void handlePasteSnippet())}>
        <span>Paste Snippet (JSON)</span><small>remap</small>
      </button>
      {onExportLibrary && (
        <button type="button" onClick={() => act(() => onExportLibrary(node.id))}>
          <span>Export Library (.ragnamox.json)</span><small>v2</small>
        </button>
      )}

      <div className="rgmx-ctx-menu__sep" />
      {!editingComponentId && node.name !== 'component' && (
        <button type="button" onClick={() => act(() => onSaveAsComponent(node.id))}>
          <span>Save as Component</span>
        </button>
      )}
      <button type="button" onClick={() => act(() => toggleHidden(node.id))}>
        <span>{node.settings._hidden ? 'Show Element' : 'Hide Element'}</span>
      </button>
      <div className="rgmx-ctx-menu__sep" />
      <button type="button" className="is-danger" onClick={() => act(() => removeElement(node.id))}>
        <span>Delete</span>
      </button>
    </div>
  );
}
