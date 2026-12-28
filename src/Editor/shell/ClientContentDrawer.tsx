import { useMemo, useState } from 'react';
import {
  getClientContentPreview,
  getClientFriendlyType,
  isClientEditable,
} from '@shared/clientEditable';
import { useEditorStore } from '../store/useEditorStore';
import { SearchInput } from '../controls/SearchInput';

export function ClientContentDrawer({
  open,
  onClose,
  onPickNode,
}: {
  open: boolean;
  onClose: () => void;
  onPickNode: (id: string) => void;
}) {
  const elementsById = useEditorStore((s) => s.elementsById);
  const rootIds = useEditorStore((s) => s.rootIds);
  const components = useEditorStore((s) => s.components);
  const [query, setQuery] = useState('');

  const items = useMemo(() => {
    const out: string[] = [];
    const seen = new Set<string>();
    const walk = (id: string) => {
      if (seen.has(id)) return;
      seen.add(id);
      const node = elementsById[id];
      if (!node || node.settings._hidden) return;
      if (isClientEditable(node, components)) out.push(id);
      for (const childId of node.children) walk(childId);
    };
    for (const rid of rootIds) walk(rid);
    return out;
  }, [elementsById, rootIds, components]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const filtered = q
    ? items.filter((id) => {
        const node = elementsById[id];
        if (!node) return false;
        const type = getClientFriendlyType(node).toLowerCase();
        const preview = getClientContentPreview(node).toLowerCase();
        return type.includes(q) || preview.includes(q);
      })
    : items;

  return (
    <aside className="rgmx-client-drawer" aria-label="Content List">
      <div className="rgmx-client-drawer__head">
        <div>
          <strong>Content List</strong>
          <small>{filtered.length} item</small>
        </div>
        <button type="button" className="rgmx-client-close" onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>
      <div className="rgmx-client-drawer__search">
        <SearchInput
          value={query}
          onValueChange={setQuery}
          placeholder="Search text or images..."
        />
      </div>
      <div className="rgmx-client-drawer__list">
        {filtered.length === 0 ? (
          <p className="rgmx-client-empty">No matching content found.</p>
        ) : (
          filtered.map((id) => {
            const node = elementsById[id];
            if (!node) return null;
            return (
              <button
                key={id}
                type="button"
                className="rgmx-client-drawer__item"
                onClick={() => onPickNode(id)}
              >
                <span className="rgmx-client-type-tag">{getClientFriendlyType(node)}</span>
                <span className="rgmx-client-item-text">{getClientContentPreview(node)}</span>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
