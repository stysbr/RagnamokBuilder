import { useState } from 'react';
import type { RagnamoxApiClient } from '@shared/apiClient';
import type { ReusableComponent } from '@shared/component';
import { useEditorStore } from '../store/useEditorStore';
import { SearchInput } from '../controls/SearchInput';
import { IconComponent } from './EditorIcons';
import { ComponentThumbnail } from './ComponentThumbnail';

interface ComponentsPanelProps {
  client: RagnamoxApiClient;
  onNotify: (kind: 'ok' | 'error', text: string) => void;
}

export function ComponentsPanel({ client, onNotify }: ComponentsPanelProps) {
  const components = useEditorStore((s) => s.components);
  const selectedId = useEditorStore((s) => s.selectedId);
  const editingComponentId = useEditorStore((s) => s.editingComponentId);
  const convertElementToComponent = useEditorStore((s) => s.convertElementToComponent);
  const insertComponentInstance = useEditorStore((s) => s.insertComponentInstance);
  const enterComponentEdit = useEditorStore((s) => s.enterComponentEdit);
  const deleteComponentLocal = useEditorStore((s) => s.deleteComponentLocal);
  const [query, setQuery] = useState('');
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);

  const q = query.trim().toLowerCase();
  const filtered = components.filter(
    (c) => !q || c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q),
  );

  const selectedNode = useEditorStore((s) => (s.selectedId ? s.elementsById[s.selectedId] : undefined));
  const canCreateFromSelected = Boolean(selectedId && selectedNode && selectedNode.name !== 'component' && !editingComponentId);

  const handleCreateFromSelected = async () => {
    if (!selectedId || !selectedNode) {
      onNotify('error', 'Select an element first to save it as a Component.');
      return;
    }
    if (selectedNode.name === 'component') {
      onNotify('error', 'Cannot wrap an existing component instance as a new component.');
      return;
    }
    const name = newName.trim();
    if (!name) return;
    setBusy(true);
    const created = convertElementToComponent(selectedId, name);
    setNewName('');
    if (created) {
      try {
        await client.post<{ saved: boolean; component: ReusableComponent }>('/components', { component: created });
        onNotify('ok', `Component "${created.name}" created & saved.`);
      } catch (err) {
        onNotify('error', err instanceof Error ? err.message : 'Failed to save component.');
      }
    }
    setBusy(false);
  };

  const handleDelete = async (cmp: ReusableComponent) => {
    setBusy(true);
    try {
      await client.delete(`/components/${cmp.id}`);
      deleteComponentLocal(cmp.id);
      onNotify('ok', `Component "${cmp.name}" deleted.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rgmx-ed-panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
      <div className="rgmx-ed-panel-header" style={{ marginBottom: 0 }}>
        <span>Components ({components.length})</span>
      </div>

      {!editingComponentId && (
        <div className="rgmx-ed-section-box" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontSize: 10.5, color: 'var(--rgmx-ui-muted)' }}>
            Save selected {selectedId ? `(#${selectedId})` : 'element'} as Component:
          </span>
          <div className="rgmx-cmp-create-row">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleCreateFromSelected();
                }
              }}
              placeholder="e.g. Hero Card, CTA Bar"
            />
            <button
              type="button"
              className="rgmx-ed-btn rgmx-ed-btn--primary"
              disabled={busy || !newName.trim() || !canCreateFromSelected}
              onClick={() => void handleCreateFromSelected()}
            >
              Save
            </button>
          </div>
        </div>
      )}

      <SearchInput
        value={query}
        onValueChange={setQuery}
        placeholder="Search components..."
      />

      {filtered.length === 0 ? (
        <p className="rgmx-ed-muted" style={{ padding: '6px 0', margin: 0 }}>
          No reusable components yet. Select any section/card and save it above.
        </p>
      ) : (
        <div className="rgmx-cmp-list">
          {filtered.map((cmp) => {
            const isEditing = editingComponentId === cmp.id;
            return (
              <div
                key={cmp.id}
                className={`rgmx-cmp-card ${isEditing ? 'is-editing' : ''}`}
              >
                <ComponentThumbnail component={cmp} />
                <div className="rgmx-cmp-card__meta">
                  <span className="rgmx-cmp-card__icon">
                    <IconComponent size={13} />
                  </span>
                  <div className="rgmx-cmp-card__text">
                    <div className="rgmx-cmp-card__name" title={cmp.name}>{cmp.name}</div>
                    <code className="rgmx-cmp-card__id">{cmp.elements.length} nodes</code>
                  </div>
                </div>
                <div className="rgmx-cmp-card__actions">
                  <button
                    type="button"
                    className="rgmx-ed-btn rgmx-ed-btn--primary"
                    style={{ flex: 1, height: 25 }}
                    disabled={Boolean(editingComponentId)}
                    onClick={() => insertComponentInstance(cmp.id, selectedId ?? '0')}
                    title="Insert instance into page"
                  >
                    + Insert
                  </button>
                  <button
                    type="button"
                    className={`rgmx-ed-btn ${isEditing ? 'rgmx-ed-btn--active' : ''}`}
                    style={{ height: 25 }}
                    onClick={() => enterComponentEdit(cmp.id)}
                    title="Edit master component"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="rgmx-ed-btn rgmx-ed-btn--danger"
                    style={{ height: 25, padding: '0 7px' }}
                    disabled={busy}
                    onClick={() => void handleDelete(cmp)}
                    title="Delete component"
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
