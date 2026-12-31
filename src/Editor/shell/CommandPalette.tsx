import { useEffect, useMemo, useRef, useState } from 'react';
import type { ElementSchema } from '@shared/element';
import { useEditorStore } from '../store/useEditorStore';

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  hint: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  schemas: ElementSchema[];
  onClose: () => void;
  onSave: () => void;
  onSync: () => void;
  onOpenGlobalStyles: () => void;
  onOpenTemplates: () => void;
  onOpenRevisions: () => void;
  onOpenHtmlImporter: () => void;
  onOpenPageSwitcher: () => void;
}

export function CommandPalette({
  open,
  schemas,
  onClose,
  onSave,
  onSync,
  onOpenGlobalStyles,
  onOpenTemplates,
  onOpenRevisions,
  onOpenHtmlImporter,
  onOpenPageSwitcher,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const elementsById = useEditorStore((s) => s.elementsById);
  const selectedId = useEditorStore((s) => s.selectedId);
  const selectElement = useEditorStore((s) => s.selectElement);
  const addElement = useEditorStore((s) => s.addElement);
  const togglePreviewMode = useEditorStore((s) => s.togglePreviewMode);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const actions: PaletteItem[] = [
      { id: 'act-save', group: 'Actions', label: 'Save Page / Component', hint: 'Ctrl+S', run: onSave },
      { id: 'act-switch-page', group: 'Actions', label: 'Switch Page / Template...', hint: 'Page Switcher', run: onOpenPageSwitcher },
      { id: 'act-gs', group: 'Actions', label: 'Open Global Styles Workspace', hint: 'Design System', run: onOpenGlobalStyles },
      { id: 'act-tpl', group: 'Actions', label: 'Open Templates & Popups Manager', hint: 'Header/Footer/Popup', run: onOpenTemplates },
      { id: 'act-rev', group: 'Actions', label: 'Open Revisions & Snapshots', hint: 'Rollback', run: onOpenRevisions },
      { id: 'act-html', group: 'Actions', label: 'Import HTML / CSS to Canvas', hint: 'Converter', run: onOpenHtmlImporter },
      { id: 'act-sync', group: 'Actions', label: 'Sync from MCP Agent', hint: 'Reload', run: onSync },
      { id: 'act-view', group: 'Actions', label: 'Toggle View Mode', hint: 'Ctrl+Shift+P', run: togglePreviewMode },
      { id: 'act-undo', group: 'Actions', label: 'Undo', hint: 'Ctrl+Z', run: undo },
      { id: 'act-redo', group: 'Actions', label: 'Redo', hint: 'Ctrl+Shift+Z', run: redo },
    ];

    const elementInserts: PaletteItem[] = schemas.map((s) => ({
      id: `ins-${s.name}`,
      group: 'Insert Element',
      label: `Add ${s.label}`,
      hint: s.category,
      run: () =>
        addElement(
          {
            id: `rgmx_${Math.random().toString(16).slice(2, 8)}`,
            name: s.name,
            parent: selectedId ?? '0',
            children: [],
            label: s.label,
            settings: {},
          },
          selectedId ?? '0',
        ),
    }));

    const jumps: PaletteItem[] = Object.values(elementsById).map((el) => ({
      id: `jmp-${el.id}`,
      group: 'Jump to Element',
      label: el.label || el.name,
      hint: `#${el.id}`,
      run: () => selectElement(el.id),
    }));

    return [...actions, ...elementInserts, ...jumps];
  }, [
    addElement,
    elementsById,
    onOpenGlobalStyles,
    onOpenHtmlImporter,
    onOpenPageSwitcher,
    onOpenRevisions,
    onOpenTemplates,
    onSave,
    onSync,
    redo,
    schemas,
    selectElement,
    selectedId,
    togglePreviewMode,
    undo,
  ]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const filtered = items
    .filter((i) => !q || i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q))
    .slice(0, 28);

  return (
    <div className="rgmx-modal-backdrop" onClick={onClose}>
      <div className="rgmx-modal-panel rgmx-modal-panel--cmd" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              onClose();
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActiveIndex((i) => Math.min(Math.max(0, filtered.length - 1), i + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIndex((i) => Math.max(0, i - 1));
            } else if (e.key === 'Enter' && filtered[activeIndex]) {
              filtered[activeIndex]!.run();
              onClose();
            }
          }}
          placeholder="Type a command, element, or #id..."
          className="rgmx-cmd-input"
        />
        <div className="rgmx-cmd-list">
          {filtered.length === 0 ? (
            <div className="rgmx-ed-muted">No matching commands.</div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`rgmx-cmd-item ${idx === activeIndex ? 'is-active' : ''}`}
                style={idx === activeIndex ? { background: 'rgba(57, 255, 102, 0.14)', borderColor: 'rgba(57, 255, 102, 0.45)' } : undefined}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => {
                  item.run();
                  onClose();
                }}
              >
                <span className="rgmx-cmd-label">
                  <small>{item.group}</small>
                  <strong>{item.label}</strong>
                </span>
                <code>{item.hint}</code>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
