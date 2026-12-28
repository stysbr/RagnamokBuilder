import { useEffect, useState } from 'react';
import { buildAiElementContext, type ElementNode } from '@shared/element';
import type { RagnamoxApiClient } from '@shared/apiClient';
import { AiChatPanel } from './AiChatPanel';

const BRIDGE_URL = 'http://127.0.0.1:4177';
const TOKEN_STORAGE_KEY = 'ragnamox_bridge_token';

interface AgentPromptBoxProps {
  client?: RagnamoxApiClient;
  pageId: number;
  node: ElementNode;
  aiConfigured?: boolean;
  aiModel?: string;
  adminUrl?: string;
  onSyncFromServer: () => Promise<void> | void;
}

export function AgentPromptBox({
  client,
  pageId,
  node,
  aiConfigured = false,
  aiModel,
  adminUrl = '/wp-admin/',
  onSyncFromServer,
}: AgentPromptBoxProps) {
  if (aiConfigured && client) {
    return (
      <AiChatPanel
        client={client}
        pageId={pageId}
        node={node}
        model={aiModel}
        onSyncFromServer={onSyncFromServer}
      />
    );
  }

  return (
    <LocalAgentFallback
      pageId={pageId}
      node={node}
      adminUrl={adminUrl}
      onSyncFromServer={onSyncFromServer}
    />
  );
}

function LocalAgentFallback({
  pageId,
  node,
  adminUrl,
  onSyncFromServer,
}: {
  pageId: number;
  node: ElementNode;
  adminUrl: string;
  onSyncFromServer: () => Promise<void> | void;
}) {
  const [prompt, setPrompt] = useState('');
  const [agent, setAgent] = useState<'agy' | 'hermes'>('agy');
  const [bridgeToken, setBridgeToken] = useState(() => {
    try {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [online, setOnline] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const authHeaders = (extra: Record<string, string> = {}): Record<string, string> => ({
    ...extra,
    ...(bridgeToken.trim() ? { Authorization: `Bearer ${bridgeToken.trim()}` } : {}),
  });

  useEffect(() => {
    let active = true;
    fetch(`${BRIDGE_URL}/health`, { headers: bridgeToken.trim() ? { Authorization: `Bearer ${bridgeToken.trim()}` } : {} })
      .then((res) => {
        if (active) setOnline(res.ok);
      })
      .catch(() => {
        if (active) setOnline(false);
      });
    return () => {
      active = false;
    };
  }, [bridgeToken]);

  const context = buildAiElementContext(pageId, node);

  const handleCopyPrompt = async () => {
    const full = `${context}\n\nInstruction:\n${prompt.trim() || '(describe your change here)'}`;
    try {
      await navigator.clipboard?.writeText(full);
      setStatus('done');
      setMessage('Prompt + context copied.');
    } catch {
      setStatus('error');
      setMessage('Clipboard write blocked by browser.');
    }
  };

  const handleSend = async () => {
    if (!prompt.trim()) return;
    setStatus('sending');
    setMessage(`Sending to ${agent}...`);
    try {
      const res = await fetch(`${BRIDGE_URL}/prompt`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ page_id: pageId, element_id: node.id, agent, context, prompt: prompt.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; stdout?: string; stderr?: string; error?: string };
      if (!res.ok || !data.ok) {
        setStatus('error');
        setMessage(data.stderr || data.error || 'Agent failed.');
        return;
      }
      setStatus('done');
      setMessage((data.stdout || 'Done! Syncing canvas...').slice(0, 180));
      setPrompt('');
      await onSyncFromServer();
    } catch {
      setStatus('error');
      setMessage('Bridge offline. Run: node mcp-server/agent-bridge.mjs');
    }
  };

  const settingsUrl = `${adminUrl.replace(/\/+$/, '')}/admin.php?page=ragnamox-settings#ai-mcp`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="rgmx-ed-section-box rgmx-ai-cta-box">
        <div className="rgmx-ed-panel-header">
          <span>Built-in AI Chat</span>
          <span className="rgmx-ed-dot">BYOK</span>
        </div>
        <p className="rgmx-ai-cta-text">
          Connect an OpenAI-compatible API key (Ragnamox ID Gateway, OpenAI, OpenRouter, or custom URL) to unlock live in-editor AI chat with direct canvas editing.
        </p>
        <a className="rgmx-ed-btn rgmx-ed-btn--primary" href={settingsUrl} target="_blank" rel="noopener noreferrer">
          Configure AI Gateway
        </a>
      </div>

      <div className="rgmx-ed-section-box rgmx-ed-agent-box">
      <div className="rgmx-ed-panel-header">
        <span>Ask Local Agent (#{node.id})</span>
        <span className={`rgmx-ed-dot ${online ? 'is-on' : ''}`} title={online ? 'Bridge online' : 'Bridge offline'}>
          {online ? 'Online' : 'Offline'}
        </span>
      </div>
      <div className="rgmx-ed-row">
        <select value={agent} onChange={(e) => setAgent(e.target.value === 'hermes' ? 'hermes' : 'agy')}>
          <option value="agy">agy CLI</option>
          <option value="hermes">hermes CLI</option>
        </select>
        <input
          type="password"
          value={bridgeToken}
          placeholder="Bridge token (opt.)"
          title="Optional Bearer token matching RAGNAMOX_BRIDGE_TOKEN"
          onChange={(e) => {
            const v = e.target.value;
            setBridgeToken(v);
            try {
              if (v) window.localStorage.setItem(TOKEN_STORAGE_KEY, v);
              else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
            } catch {
              // ignore storage errors
            }
          }}
        />
      </div>
      <textarea
        rows={3}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder={`e.g. Make #${node.id} background dark blue with larger padding`}
      />
      <div className="rgmx-ed-id-actions">
        <button type="button" className="rgmx-ed-btn" onClick={handleCopyPrompt}>
          Copy Prompt
        </button>
        <button
          type="button"
          className="rgmx-ed-btn rgmx-ed-btn--primary"
          onClick={handleSend}
          disabled={status === 'sending' || !prompt.trim()}
        >
          {status === 'sending' ? 'Running...' : 'Send to Agent'}
        </button>
      </div>
      {message && <p className={`rgmx-ed-agent-msg ${status === 'error' ? 'is-err' : ''}`}>{message}</p>}
      </div>
    </div>
  );
}
