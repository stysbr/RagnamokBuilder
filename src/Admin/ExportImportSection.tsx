import { useState } from 'react';
import type { RagnamoxApiClient } from '@shared/apiClient';

interface ExportImportSectionProps {
  client: RagnamoxApiClient;
}

interface StandaloneThemeResult {
  ok?: boolean;
  filename?: string;
  download_url?: string;
  path?: string;
  error?: string;
}

interface PackageImportResult {
  imported?: boolean;
  pages_created?: number;
  components_imported?: number;
}

export function ExportImportSection({ client }: ExportImportSectionProps) {
  const [pageIdsText, setPageIdsText] = useState('');
  const [themeName, setThemeName] = useState('Ragnamox Export');
  const [themeSlug, setThemeSlug] = useState('ragnamox-export');
  const [importText, setImportText] = useState('');
  const [busy, setBusy] = useState<'none' | 'export' | 'import' | 'theme'>('none');
  const [message, setMessage] = useState<string>('');
  const [archiveFilename, setArchiveFilename] = useState<string>('');

  const parseIds = (): number[] =>
    pageIdsText
      .split(/[,\s]+/)
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n > 0);

  const handleExportPackage = async () => {
    setBusy('export');
    setMessage('');
    try {
      const pkg = await client.post<Record<string, unknown>>('/export/package', { pageIds: parseIds() });
      const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ragnamox-package-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage('Package JSON exported and downloaded.');
    } catch {
      setMessage('Failed to export package JSON.');
    } finally {
      setBusy('none');
    }
  };

  const handleImportFile = async (file: File | null) => {
    if (!file) return;
    setImportText(await file.text());
  };

  const handleImportPackage = async () => {
    if (!importText.trim()) {
      setMessage('Paste or select a package JSON file first.');
      return;
    }
    setBusy('import');
    setMessage('');
    try {
      const parsed = JSON.parse(importText) as Record<string, unknown>;
      const res = await client.post<PackageImportResult>('/import/package', parsed);
      if (res.imported) {
        setMessage(
          `Package imported: ${res.pages_created ?? 0} page(s), ${res.components_imported ?? 0} component(s).`,
        );
      } else {
        setMessage('Import rejected: expected format "ragnamox-package".');
      }
    } catch {
      setMessage('Invalid JSON or import failed.');
    } finally {
      setBusy('none');
    }
  };

  const handleBuildTheme = async () => {
    setBusy('theme');
    setMessage('');
    setArchiveFilename('');
    try {
      const res = await client.post<StandaloneThemeResult>('/export/standalone-theme', {
        name: themeName.trim() || 'Ragnamox Export',
        slug: themeSlug.trim() || 'ragnamox-export',
        pageIds: parseIds(),
      });
      if (res.ok) {
        setMessage('Standalone production theme ZIP generated.');
        if (res.filename) setArchiveFilename(res.filename);
      } else {
        setMessage(res.error || 'Failed to build standalone theme ZIP.');
      }
    } catch {
      setMessage('Failed to build standalone theme ZIP.');
    } finally {
      setBusy('none');
    }
  };

  const handleDownloadTheme = async () => {
    if (!archiveFilename) return;
    setBusy('theme');
    try {
      const blob = await client.getBlob(`/export/standalone-theme/download?file=${encodeURIComponent(archiveFilename)}`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = archiveFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setMessage('Failed to download standalone theme ZIP.');
    } finally {
      setBusy('none');
    }
  };

  return (
    <section className="rgmx-ed-card">
      <h2>Export / Import &amp; Standalone Theme ZIP</h2>

      <label className="rgmx-ed-field">
        <span>Page IDs (optional, comma-separated; leave empty for all builder pages)</span>
        <input
          type="text"
          value={pageIdsText}
          placeholder="e.g. 5, 12, 18"
          onChange={(e) => setPageIdsText(e.target.value)}
        />
      </label>

      <div className="rgmx-ed-row" style={{ marginTop: 8 }}>
        <button type="button" className="button" disabled={busy !== 'none'} onClick={() => void handleExportPackage()}>
          {busy === 'export' ? 'Exporting...' : 'Export Package JSON'}
        </button>
      </div>

      <hr style={{ margin: '16px 0', border: 0, borderTop: '1px solid #e2e8f0' }} />

      <div className="rgmx-ed-field">
        <span>Import Package JSON</span>
        <input type="file" accept=".json,application/json" onChange={(e) => void handleImportFile(e.target.files?.[0] ?? null)} />
        <textarea
          rows={4}
          value={importText}
          placeholder='{"format": "ragnamox-package", "styles": {...}, "components": [...], "pages": [...]}'
          onChange={(e) => setImportText(e.target.value)}
          style={{ width: '100%', fontFamily: 'monospace', marginTop: 6 }}
        />
        <div className="rgmx-ed-row" style={{ marginTop: 6 }}>
          <button type="button" className="button" disabled={busy !== 'none'} onClick={() => void handleImportPackage()}>
            {busy === 'import' ? 'Importing...' : 'Import Package'}
          </button>
        </div>
      </div>

      <hr style={{ margin: '16px 0', border: 0, borderTop: '1px solid #e2e8f0' }} />

      <div className="rgmx-ed-row">
        <label className="rgmx-ed-field" style={{ flex: 1 }}>
          <span>Theme Name</span>
          <input type="text" value={themeName} onChange={(e) => setThemeName(e.target.value)} />
        </label>
        <label className="rgmx-ed-field" style={{ flex: 1 }}>
          <span>Theme Slug</span>
          <input type="text" value={themeSlug} onChange={(e) => setThemeSlug(e.target.value)} />
        </label>
      </div>
      <div className="rgmx-ed-row" style={{ marginTop: 8 }}>
        <button type="button" className="button button-secondary" disabled={busy !== 'none'} onClick={() => void handleBuildTheme()}>
          {busy === 'theme' ? 'Building ZIP...' : 'Build Standalone Theme ZIP'}
        </button>
        {archiveFilename && (
          <button type="button" className="button button-primary" disabled={busy !== 'none'} onClick={() => void handleDownloadTheme()}>
            Download ZIP
          </button>
        )}
      </div>

      {message && <p style={{ marginTop: 10, fontWeight: 500 }}>{message}</p>}
    </section>
  );
}
