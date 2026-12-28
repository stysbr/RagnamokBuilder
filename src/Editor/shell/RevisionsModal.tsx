import { useCallback, useEffect, useState } from 'react';
import type { RagnamoxApiClient } from '@shared/apiClient';
import type { ElementNode } from '@shared/element';
import type { MotionTimeline } from '@shared/motion';
import { useEditorStore } from '../store/useEditorStore';

interface RevisionMeta {
  id: string;
  createdAt: string;
  author: string;
  note: string;
  elementCount: number;
}

interface RevisionsModalProps {
  open: boolean;
  client: RagnamoxApiClient;
  pageId: number;
  onClose: () => void;
  onNotify: (kind: 'ok' | 'error', text: string) => void;
}

export function RevisionsModal({ open, client, pageId, onClose, onNotify }: RevisionsModalProps) {
  const [list, setList] = useState<RevisionMeta[]>([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const setElements = useEditorStore((s) => s.hydrate);
  const globalStyles = useEditorStore((s) => s.globalStyles);
  const pageTitle = useEditorStore((s) => s.pageTitle);

  const load = useCallback(async () => {
    if (!pageId) return;
    try {
      const res = await client.get<{ revisions: RevisionMeta[] }>(`/pages/${pageId}/revisions`);
      setList(res.revisions ?? []);
    } catch {
      setList([]);
    }
  }, [client, pageId]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  if (!open) return null;

  const createSnap = async () => {
    setBusy(true);
    try {
      const state = useEditorStore.getState();
      if (!state.editingComponentId && state.dirty) {
        await Promise.all([
          client.post(`/pages/${pageId}/content`, { elements: state.getElementsArray() }),
          client.post(`/pages/${pageId}/timelines`, { timelines: state.timelines }),
        ]);
        state.markClean();
      }
      await client.post(`/pages/${pageId}/revisions`, { note: note.trim() || 'Manual snapshot' });
      setNote('');
      await load();
      onNotify('ok', 'Snapshot saved to database.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Snapshot failed.');
    } finally {
      setBusy(false);
    }
  };

  const restore = async (revId: string) => {
    setBusy(true);
    try {
      const res = await client.post<{ restored: boolean; elements: ElementNode[]; timelines: MotionTimeline[] }>(
        `/pages/${pageId}/revisions/restore`,
        { revisionId: revId },
      );
      if (res.restored) {
        setElements({ pageId, pageTitle, elements: res.elements, globalStyles, timelines: res.timelines });
        onNotify('ok', 'Revision restored.');
        onClose();
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Restore failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rgmx-modal-backdrop" onClick={onClose}>
      <div className="rgmx-modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="rgmx-modal-head">
          <strong>Revisions &amp; Snapshots</strong>
          <button type="button" className="rgmx-ed-btn" onClick={onClose}>Close</button>
        </div>
        <div className="rgmx-ed-row" style={{ marginBottom: 12 }}>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Snapshot note (e.g. Before MCP edit)" />
          <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" disabled={busy} onClick={() => void createSnap()}>
            + Save Snapshot
          </button>
        </div>
        <div className="rgmx-modal-list">
          {list.length === 0 ? (
            <p className="rgmx-ed-muted" style={{ margin: 0 }}>No saved snapshots yet. Create one before large edits or MCP runs.</p>
          ) : (
            list.map((rev) => (
              <div key={rev.id} className="rgmx-modal-row">
                <div>
                  <strong style={{ fontSize: 12 }}>{rev.note}</strong>
                  <div style={{ fontSize: 10.5, color: 'var(--rgmx-ui-muted)' }}>
                    {rev.author} · {rev.elementCount} nodes · {new Date(rev.createdAt).toLocaleString()}
                  </div>
                </div>
                <button type="button" className="rgmx-ed-btn" disabled={busy} onClick={() => void restore(rev.id)}>
                  Restore
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
