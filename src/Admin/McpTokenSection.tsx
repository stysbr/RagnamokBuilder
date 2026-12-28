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
  const [copied, setCopied] = useState<'none' | 'token' | 'snippet' | 'prompt'>('none');
  const [revoking, setRevoking] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestMcpResponse | null>(null);

  const mcpEndpoint = `${restUrl.replace(/\/$/, '')}/mcp`;
  const tokenPlaceholder = mcpToken || '<PASTE_YOUR_RAGNAMOX_MCP_TOKEN>';
  const streamableHttpObj = {
    mcpServers: {
      'rgmx-mcp': {
        type: 'http',
        url: mcpEndpoint,
        headers: {
          Authorization: `Bearer ${tokenPlaceholder}`,
        },
      },
    },
  };
  const snippetJson = JSON.stringify(streamableHttpObj, null, 2);
  const installPrompt = [
    'Install and connect the Ragnamox Builder MCP server (`rgmx-mcp`) using Streamable HTTP directly.',
    '',
    'Server details:',
    `- Name: rgmx-mcp`,
    `- Transport: Streamable HTTP (type: "http")`,
    `- Endpoint URL: ${mcpEndpoint}`,
    `- Header: Authorization: Bearer ${tokenPlaceholder}`,
    '',
    'Add this entry to your MCP client config:',
    '```json',
    snippetJson,
    '```',
    '',
    'After connecting, call `tools/list` to verify all Ragnamox Builder tools are available.',
    '',
    'Widget & style rules:',
    '- Always call `get_elements_schema`, `get_global_styles`, and `list_components` before building pages.',
    '- Prefer native Ragnamox widgets (`section`, `container`, `div`, `heading`, `text`, `button`, `image`, `back-to-top`, etc.), native `_`-prefixed style keys (`_padding`, `_color`, `_backgroundColor`, etc.), existing CSS variables (`var(--...)`), global classes, and reusable components.',
    '- Put any custom CSS inside `_cssCustom` so it is always visible and editable in the Inspector Custom CSS panel.',
    '- Use `code` or `custom-html` ONLY for custom features with no native widget (e.g. custom `<canvas>` animations or custom scripts).',
  ].join('\n');

  const copyText = async (text: string, kind: 'token' | 'snippet' | 'prompt') => {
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
          <span>MCP Client Config — Streamable HTTP (<code>rgmx-mcp</code>)</span>
          <div className="rgmx-ed-row">
            <button
              type="button"
              className="button button-primary"
              onClick={() => void copyText(installPrompt, 'prompt')}
            >
              {copied === 'prompt' ? 'Copied Prompt!' : 'Copy Install Prompt'}
            </button>
            <button type="button" className="button" onClick={() => void copyText(snippetJson, 'snippet')}>
              {copied === 'snippet' ? 'Copied JSON' : 'Copy JSON'}
            </button>
          </div>
        </div>
        <pre className="rgmx-ed-pre">{snippetJson}</pre>
      </div>
    </section>
  );
}
