import { useState } from 'react';
import type { RagnamoxApiClient } from '@shared/apiClient';
import type { ElementNode } from '@shared/element';
import { useEditorStore } from '../store/useEditorStore';

interface HtmlImporterModalProps {
  open: boolean;
  client: RagnamoxApiClient;
  onClose: () => void;
  onNotify: (kind: 'ok' | 'error', text: string) => void;
}

export function HtmlImporterModal({ open, client, onClose, onNotify }: HtmlImporterModalProps) {
  const [label, setLabel] = useState('Imported Block');
  const [mode, setMode] = useState<'parse' | 'raw'>('parse');
  const [html, setHtml] = useState('');
  const [css, setCss] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleImport = async () => {
    if (!html.trim()) return;
    setBusy(true);
    try {
      const res = await client.post<{ elements: ElementNode[] }>('/convert/html', { label, mode, html, css });
      if (!Array.isArray(res.elements) || res.elements.length === 0) {
        onNotify('error', 'No elements converted.');
        return;
      }
      useEditorStore.getState().appendElements(res.elements);
      setHtml('');
      setCss('');
      onNotify('ok', `Imported ${res.elements.length} element(s) to Canvas.`);
      onClose();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rgmx-modal-backdrop" onClick={onClose}>
      <div className="rgmx-modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="rgmx-modal-head">
          <strong>Import HTML / CSS to Ragnamox</strong>
          <button type="button" className="rgmx-ed-btn" onClick={onClose}>Close</button>
        </div>
        <div className="rgmx-ed-row" style={{ marginBottom: 8 }}>
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Block label" style={{ flex: 1 }} />
          <select value={mode} onChange={(e) => setMode(e.target.value === 'raw' ? 'raw' : 'parse')} style={{ width: 175 }}>
            <option value="parse">Parse Editable Nodes</option>
            <option value="raw">Keep Raw HTML/Code</option>
          </select>
        </div>
        <textarea
          rows={7}
          className="rgmx-ed-mono"
          style={{ width: '100%', marginBottom: 8 }}
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          placeholder='<section class="hero"><h1>Hello</h1><p>World</p><a href="#">CTA</a></section>'
        />
        {mode === 'raw' && (
          <textarea
            rows={4}
            className="rgmx-ed-mono"
            style={{ width: '100%', marginBottom: 8 }}
            value={css}
            onChange={(e) => setCss(e.target.value)}
            placeholder="Optional scoped CSS..."
          />
        )}
        <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" disabled={busy || !html.trim()} onClick={() => void handleImport()}>
          {busy ? 'Converting...' : 'Convert & Insert to Canvas'}
        </button>
      </div>
    </div>
  );
}
