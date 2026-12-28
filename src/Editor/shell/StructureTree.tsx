import { useState, type DragEvent, type MouseEvent } from 'react';
import { ChevronDownIcon, ChevronRightIcon } from '@radix-ui/react-icons';
import { computeDropPosition, NESTABLE_TYPES, type DropPosition } from '@shared/dnd';
import { insertDefaultElementTree } from '@shared/elementDefaults';
import { useEditorStore } from '../store/useEditorStore';
import { CanvasContextMenu, type CanvasMenuState } from './CanvasContextMenu';
import { ElementIcon } from './ElementIcon';
import { SearchInput } from '../controls/SearchInput';

interface TreeRowProps {
  id: string;
  depth: number;
  query: string;
  onContextMenu: (e: MouseEvent, elementId: string) => void;
}

function TreeRow({ id, depth, query, onContextMenu }: TreeRowProps) {
  const node = useEditorStore((s) => s.elementsById[id]);
  const selectedId = useEditorStore((s) => s.selectedId);
  const selectElement = useEditorStore((s) => s.selectElement);
  const moveElementTo = useEditorStore((s) => s.moveElementTo);
  const addElement = useEditorStore((s) => s.addElement);
  const removeElement = useEditorStore((s) => s.removeElement);
  const [dropPos, setDropPos] = useState<DropPosition | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  if (!node) return null;
  const isSelected = selectedId === node.id;
  const isNestable = NESTABLE_TYPES.has(node.name);
  const q = query.trim().toLowerCase();
  const matchesSelf = !q || node.id.toLowerCase().includes(q) || node.name.toLowerCase().includes(q) || (node.label ?? '').toLowerCase().includes(q);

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
      selectElement(rootId);
    }
  };

  const dropClass = dropPos ? `rgmx-ed-drop-${dropPos}` : '';

  return (
    <div>
      <div
        draggable
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragLeave={() => setDropPos(null)}
        onDrop={onDrop}
        className={`rgmx-ed-tree-row ${isSelected ? 'rgmx-ed-tree-row--active' : ''} ${node.settings._hidden ? 'is-hidden' : ''} ${dropClass}`}
        style={{ paddingLeft: `${6 + depth * 14}px`, opacity: matchesSelf ? (node.settings._hidden ? 0.5 : 1) : 0.35 }}
        title={`${node.label || node.name} (${node.name}) · #${node.id} — right-click for actions`}
        onClick={() => selectElement(node.id)}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          selectElement(node.id);
          onContextMenu(e, node.id);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') selectElement(node.id);
        }}
      >
        <span className="rgmx-ed-tree-label">
          {node.children.length > 0 ? (
            <button
              type="button"
              className="rgmx-ed-tree-twisty"
              onClick={(e) => {
                e.stopPropagation();
                setCollapsed((v) => !v);
              }}
              title={collapsed ? 'Expand' : 'Collapse'}
            >
              {collapsed ? <ChevronRightIcon width={11} height={11} aria-hidden /> : <ChevronDownIcon width={11} height={11} aria-hidden />}
            </button>
          ) : (
            <span className="rgmx-ed-tree-twisty rgmx-ed-tree-twisty--empty" />
          )}
          <span className="rgmx-ed-tree-icon" aria-hidden="true">
            <ElementIcon name={node.name} size={13} />
          </span>
          <span className="rgmx-ed-tree-text">{node.label || node.name}</span>
        </span>
        {Boolean(node.settings._hidden) && (
          <span className="rgmx-ed-tree-hidden-tag" title="Hidden element">hidden</span>
        )}
        <button
          type="button"
          className="rgmx-ed-tree-del"
          title={`Delete ${node.label || node.name}`}
          aria-label={`Delete ${node.label || node.name}`}
          onClick={(e) => {
            e.stopPropagation();
            removeElement(node.id);
          }}
        >
          ×
        </button>
      </div>
      {!collapsed && node.children.map((childId) => (
        <TreeRow key={childId} id={childId} depth={depth + 1} query={query} onContextMenu={onContextMenu} />
      ))}
    </div>
  );
}

export function StructureTree({
  onSaveAsComponent,
  onExportLibrary,
  onNotify,
}: {
  onSaveAsComponent?: (elementId: string) => void;
  onExportLibrary?: (elementId: string) => void;
  onNotify?: (kind: 'ok' | 'error', text: string) => void;
} = {}) {
  const rootIds = useEditorStore((s) => s.rootIds);
  const addElement = useEditorStore((s) => s.addElement);
  const [query, setQuery] = useState('');
  const [ctxMenu, setCtxMenu] = useState<CanvasMenuState | null>(null);

  const handleOpenMenu = (e: MouseEvent, elementId: string) => {
    setCtxMenu({ elementId, x: e.clientX, y: e.clientY });
  };

  const addQuickSection = () => {
    const id = `rgmx_${Math.random().toString(16).slice(2, 8)}`;
    addElement({
      id,
      name: 'section',
      parent: '0',
      children: [],
      label: 'New Section',
      settings: { _padding: { top: '4rem', bottom: '4rem' } },
    });
  };

  return (
    <div className="rgmx-ed-panel-body">
      <div className="rgmx-ed-panel-header">
        <span>Structure</span>
        <button type="button" className="rgmx-ed-btn" onClick={addQuickSection}>+ Section</button>
      </div>
      <SearchInput
        className="rgmx-ed-picker-search"
        value={query}
        onValueChange={setQuery}
        placeholder="Search structure..."
        style={{ marginBottom: 8 }}
      />
      {rootIds.length === 0 ? (
        <p className="rgmx-ed-muted">Empty page. Add a section or generate via MCP agent.</p>
      ) : (
        rootIds.map((id) => <TreeRow key={id} id={id} depth={0} query={query} onContextMenu={handleOpenMenu} />)
      )}
      <CanvasContextMenu
        menu={ctxMenu}
        onClose={() => setCtxMenu(null)}
        onSaveAsComponent={(id) => onSaveAsComponent?.(id)}
        onExportLibrary={onExportLibrary}
        onNotify={onNotify}
      />
    </div>
  );
}
