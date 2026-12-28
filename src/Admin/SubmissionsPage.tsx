import { useCallback, useEffect, useState } from 'react';
import type { RagnamoxApiClient } from '@shared/apiClient';
import type { SubmissionItem } from './types';

interface SubmissionsResponse {
  items: SubmissionItem[];
  total: number;
  forms: string[];
}

interface ExportCsvResponse {
  csv: string;
  count: number;
}

function summarizePayload(payload: Record<string, unknown>): string {
  const entries = Object.entries(payload).slice(0, 3);
  if (entries.length === 0) return '—';
  return entries
    .map(([k, v]) => `${k}: ${typeof v === 'string' || typeof v === 'number' ? String(v) : JSON.stringify(v)}`)
    .join(' · ');
}

export function SubmissionsPage({ client }: { client: RagnamoxApiClient }) {
  const [items, setItems] = useState<SubmissionItem[]>([]);
  const [forms, setForms] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [formFilter, setFormFilter] = useState('');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [active, setActive] = useState<SubmissionItem | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query), 250);
    return () => window.clearTimeout(t);
  }, [query]);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (formFilter) params.set('form_id', formFilter);
      if (debouncedQuery.trim()) params.set('q', debouncedQuery.trim());
      params.set('limit', '100');
      const qs = params.toString();
      const res = await client.get<SubmissionsResponse>(`/submissions${qs ? `?${qs}` : ''}`);
      setItems(Array.isArray(res.items) ? res.items : []);
      setForms(Array.isArray(res.forms) ? res.forms : []);
      setTotal(typeof res.total === 'number' ? res.total : 0);
    } catch {
      setError('Failed to load form submissions.');
    } finally {
      setLoading(false);
    }
  }, [client, formFilter, debouncedQuery]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = async (id: number) => {
    try {
      await client.delete(`/submissions/${id}`);
      if (active?.id === id) setActive(null);
      await load();
    } catch {
      setError('Failed to delete submission.');
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setError('');
    try {
      const qs = formFilter ? `?form_id=${encodeURIComponent(formFilter)}` : '';
      const res = await client.get<ExportCsvResponse>(`/submissions/export-csv${qs}`);
      const blob = new Blob([res.csv ?? ''], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ragnamox-submissions${formFilter ? `-${formFilter}` : ''}-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError('Failed to export CSV.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="rgmx-ed-stack">
      <section className="rgmx-ed-card">
        <div className="rgmx-ed-row rgmx-ed-row--between">
          <div className="rgmx-ed-row">
            <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
              <input
                type="text"
                placeholder="Search payload or form ID..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                style={{ minWidth: 240, paddingRight: 26 }}
              />
              {query !== '' && (
                <button type="button" onClick={() => setQuery('')} aria-label="Clear search" title="Clear search" style={{ position: 'absolute', right: 6, background: 'transparent', border: 0, cursor: 'pointer', color: '#64748b', padding: '0 4px', fontSize: 15, lineHeight: 1 }}>×</button>
              )}
            </div>
            <select value={formFilter} onChange={(e) => setFormFilter(e.target.value)}>
              <option value="">All Forms ({total})</option>
              {forms.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <button type="button" className="button" onClick={() => void load()} disabled={loading}>
              Refresh
            </button>
          </div>
          <button
            type="button"
            className="button button-primary"
            onClick={() => void handleExportCsv()}
            disabled={exporting || total === 0}
          >
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>

        {error && <p className="rgmx-ed-status rgmx-ed-status--err">{error}</p>}

        {loading ? (
          <p className="rgmx-ed-muted">Loading submissions...</p>
        ) : items.length === 0 ? (
          <p className="rgmx-ed-muted">No form submissions found.</p>
        ) : (
          <div className="rgmx-ed-table-wrap">
            <table className="widefat striped rgmx-ed-table">
              <thead>
                <tr>
                  <th style={{ width: 64 }}>ID</th>
                  <th>Form</th>
                  <th>Summary</th>
                  <th style={{ width: 72 }}>Post</th>
                  <th style={{ width: 160 }}>Created</th>
                  <th style={{ width: 132 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>#{item.id}</td>
                    <td>
                      <code>{item.form_id || 'default'}</code>
                    </td>
                    <td className="rgmx-ed-cell-summary">{summarizePayload(item.payload)}</td>
                    <td>{item.post_id > 0 ? `#${item.post_id}` : '—'}</td>
                    <td>{item.created_at}</td>
                    <td>
                      <div className="rgmx-ed-row" style={{ gap: 6 }}>
                        <button type="button" className="button button-small" onClick={() => setActive(item)}>
                          View
                        </button>
                        <button
                          type="button"
                          className="button button-small rgmx-ed-btn-danger"
                          onClick={() => void handleDelete(item.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {active && (
        <div className="rgmx-ed-modal-backdrop" onClick={() => setActive(null)} role="presentation">
          <div
            className="rgmx-ed-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Submission #${active.id}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rgmx-ed-row rgmx-ed-row--between">
              <h3>
                Submission #{active.id} <code>{active.form_id}</code>
              </h3>
              <button type="button" className="button button-small" onClick={() => setActive(null)}>
                Close
              </button>
            </div>
            <p className="rgmx-ed-muted" style={{ margin: '4px 0 12px' }}>
              Post #{active.post_id || '—'} · {active.created_at}
            </p>
            <dl className="rgmx-ed-kv">
              {Object.entries(active.payload).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {typeof v === 'string' || typeof v === 'number' ? String(v) : JSON.stringify(v, null, 2)}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="rgmx-ed-row" style={{ justifyContent: 'flex-end', marginTop: 14 }}>
              <button
                type="button"
                className="button rgmx-ed-btn-danger"
                onClick={() => void handleDelete(active.id)}
              >
                Delete Entry
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
