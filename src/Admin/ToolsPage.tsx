import { useState } from 'react';
import type { RagnamokApiClient } from '@shared/apiClient';
import { ExportImportSection } from './ExportImportSection';
import type { AdminStats } from './types';

interface RegenerateCssResponse {
  ok: boolean;
  message: string;
  stats: AdminStats;
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ToolsPage({
  client,
  initialStats,
}: {
  client: RagnamokApiClient;
  initialStats?: AdminStats;
}) {
  const [stats, setStats] = useState<AdminStats | undefined>(initialStats);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const handleRegenerateCss = async () => {
    setBusy(true);
    setMessage('');
    setIsError(false);
    try {
      const res = await client.post<RegenerateCssResponse>('/tools/regenerate-css', {});
      if (res.stats) setStats(res.stats);
      setMessage(res.message || 'Derived CSS cache cleared.');
    } catch {
      setIsError(true);
      setMessage('Failed to regenerate derived CSS cache.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rgm-ed-stack">
      <section className="rgm-ed-card">
        <h2>Derived CSS Cache</h2>
        <p className="rgm-ed-muted" style={{ margin: 0 }}>
          Clear cached <code>post-*.css</code> files in <code>wp-content/uploads/ragnamok/css/</code>.
          Stylesheets recompile automatically on the next page visit.
        </p>
        <div className="rgm-ed-row" style={{ marginTop: 6 }}>
          <span className="rgm-ed-pill">
            {stats?.css_cache_files ?? 0} cached file(s)
          </span>
          <span className="rgm-ed-pill">
            {formatBytes(stats?.css_cache_bytes ?? 0)}
          </span>
          <button
            type="button"
            className="button button-primary"
            disabled={busy}
            onClick={() => void handleRegenerateCss()}
          >
            {busy ? 'Clearing Cache...' : 'Regenerate All Derived CSS'}
          </button>
        </div>
        {message && (
          <p className={`rgm-ed-status ${isError ? 'rgm-ed-status--err' : 'rgm-ed-status--ok'}`} style={{ margin: 0 }}>
            {message}
          </p>
        )}
      </section>

      <ExportImportSection client={client} />
    </div>
  );
}
