import { useState } from 'react';
import type { RagnamoxApiClient } from '@shared/apiClient';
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
  client: RagnamoxApiClient;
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
    <div className="rgmx-ed-stack">
      <section className="rgmx-ed-card">
        <h2>Derived CSS Cache</h2>
        <p className="rgmx-ed-muted" style={{ margin: 0 }}>
          Clear cached <code>post-*.css</code> files in <code>wp-content/uploads/ragnamox/css/</code>.
          Stylesheets recompile automatically on the next page visit.
        </p>
        <div className="rgmx-ed-row" style={{ marginTop: 6 }}>
          <span className="rgmx-ed-pill">
            {stats?.css_cache_files ?? 0} cached file(s)
          </span>
          <span className="rgmx-ed-pill">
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
          <p className={`rgmx-ed-status ${isError ? 'rgmx-ed-status--err' : 'rgmx-ed-status--ok'}`} style={{ margin: 0 }}>
            {message}
          </p>
        )}
      </section>

      <ExportImportSection client={client} />
    </div>
  );
}
