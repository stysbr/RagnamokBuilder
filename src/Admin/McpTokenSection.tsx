import { useState } from 'react';
import type { RagnamoxApiClient } from '@shared/apiClient';
import type { RagnamoxSettings } from './types';

interface McpTokenSectionProps {
  client: RagnamoxApiClient;
  restUrl: string;
  settings: RagnamoxSettings;
  mcpToken: string;
  onChangeEnabled: (enabled: boolean) => void;
  onChangeToken: (token: string) => void;
  onRevokeToken: () => Promise<void>;
}

interface TestMcpResponse {
  ok: boolean;
  enabled: boolean;
  token_configured: boolean;
  tools_count: number;
  message: string;
}

function generateSecureToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return 'rgmx_' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function McpTokenSection({
  client,
  restUrl,
  settings,
  mcpToken,
  onChangeEnabled,
  onChangeToken,
  onRevokeToken,
}: McpTokenSectionProps) {
  const [copied, setCopied] = useState<'none' | 'token' | 'snippet'>('none');
  const [revoking, setRevoking] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestMcpResponse | null>(null);

  const mcpEndpoint = `${restUrl.replace(/\/$/, '')}/mcp`;
  const snippetObj = {
    mcpServers: {
      ragnamox: {
        command: 'node',
        args: ['mcp-server/stdio-bridge.mjs'],
        env: {
          RAGNAMOX_MCP_URL: mcpEndpoint,
          RAGNAMOX_MCP_TOKEN: mcpToken || '<PASTE_YOUR_GENERATED_TOKEN>',
        },
      },
    },
  };
  const snippetJson = JSON.stringify(snippetObj, null, 2);

  const copyText = async (text: string, kind: 'token' | 'snippet') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      setTimeout(() => setCopied('none'), 1800);
    } catch {
      setCopied('none');
    }
  };

  const handleRevoke = async () => {
    setRevoking(true);
    try {
      await onRevokeToken();
      setTestResult(null);
    } finally {
      setRevoking(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await client.post<TestMcpResponse>('/tools/test-mcp', {});
      setTestResult(res);
    } catch {
      setTestResult({
        ok: false,
        enabled: settings.enable_mcp_server,
        token_configured: settings.mcp_token_configured,
        tools_count: 0,
        message: 'Failed to reach /tools/test-mcp endpoint.',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <section className="rgmx-ed-card">
      <div className="rgmx-ed-row rgmx-ed-row--between">
        <h2>Native MCP Server (AI Agent Access)</h2>
        <button type="button" className="button" disabled={testing} onClick={() => void handleTest()}>
          {testing ? 'Testing...' : 'Test MCP Connection'}
        </button>
      </div>

      {testResult && (
        <p className={`rgmx-ed-status ${testResult.ok ? 'rgmx-ed-status--ok' : 'rgmx-ed-status--err'}`} style={{ margin: 0 }}>
          {testResult.ok ? '✓ ' : '⚠ '}
          {testResult.message}
        </p>
      )}

      <label className="rgmx-ed-toggle">
        <input
          type="checkbox"
          checked={settings.enable_mcp_server}
          onChange={(e) => onChangeEnabled(e.target.checked)}
        />
        Enable MCP endpoint (<code>{mcpEndpoint}</code>)
      </label>

      <label className="rgmx-ed-field">
        <span>
          Internal Bearer Token{' '}
          {settings.mcp_token_configured ? '(configured — leave blank to keep)' : '(not set)'}
        </span>
        <div className="rgmx-ed-row">
          <input
            type="text"
            value={mcpToken}
            placeholder="Generate or enter internal MCP token"
            onChange={(e) => onChangeToken(e.target.value)}
            style={{ flex: 1, fontFamily: 'monospace' }}
          />
          <button
            type="button"
            className="button"
            onClick={() => onChangeToken(generateSecureToken())}
          >
            Generate
          </button>
          <button
            type="button"
            className="button"
            disabled={!mcpToken}
            onClick={() => void copyText(mcpToken, 'token')}
          >
            {copied === 'token' ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            className="button"
            disabled={!settings.mcp_token_configured || revoking}
            onClick={() => void handleRevoke()}
          >
            {revoking ? 'Revoking...' : 'Revoke'}
          </button>
        </div>
        {mcpToken && (
          <small style={{ color: '#64748b' }}>
            Click <strong>Save Settings</strong> below to activate this token. It is stored as SHA-256 hash only.
          </small>
        )}
      </label>

      <div className="rgmx-ed-field" style={{ marginTop: 12 }}>
        <div className="rgmx-ed-row rgmx-ed-row--between">
          <span>MCP Client Config (<code>stdio-bridge.mjs</code>)</span>
          <button type="button" className="button" onClick={() => void copyText(snippetJson, 'snippet')}>
            {copied === 'snippet' ? 'Copied JSON' : 'Copy JSON'}
          </button>
        </div>
        <pre className="rgmx-ed-pre">{snippetJson}</pre>
      </div>
    </section>
  );
}
