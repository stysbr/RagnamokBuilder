import { useState } from 'react';
import type { RagnamoxApiClient } from '@shared/apiClient';
import type { RagnamoxSettings } from './types';

type AiProviderId = RagnamoxSettings['ai_provider'];

interface AiGatewaySectionProps {
  client: RagnamoxApiClient;
  settings: RagnamoxSettings;
  aiApiKey: string;
  onChange: (patch: Partial<RagnamoxSettings>) => void;
  onChangeApiKey: (key: string) => void;
  onRevokeApiKey: () => Promise<void>;
}

interface TestAiResponse {
  ok: boolean;
  model?: string;
  message: string;
}

const PROVIDER_PRESETS: Array<{
  id: AiProviderId;
  label: string;
  defaultBaseUrl: string;
  defaultModel: string;
  note: string;
}> = [
  {
    id: 'ragnamox_gateway',
    label: 'Ragnamox AI Gateway (ID Partner)',
    defaultBaseUrl: 'https://gateway.ragnamox.dev/v1',
    defaultModel: 'gpt-4o-mini',
    note: 'OpenAI-compatible gateway partner slot (Indonesia). Paste your API token to enable live in-editor AI chat with automatic MCP tool execution.',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    note: 'Bring your own OpenAI API key. Billed directly by OpenAI.',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    note: 'Access Claude, Gemini, Llama, DeepSeek, and GPT models through one OpenAI-compatible key.',
  },
  {
    id: 'custom',
    label: 'Custom OpenAI-Compatible URL',
    defaultBaseUrl: '',
    defaultModel: 'gpt-4o-mini',
    note: 'Use any OpenAI-compatible /v1/chat/completions endpoint (HTTPS required in production; localhost allowed in dev mode).',
  },
];

const MODEL_SUGGESTIONS = [
  'gpt-4o-mini',
  'gpt-4.1-mini',
  'gpt-4o',
  'openai/gpt-4o-mini',
  'anthropic/claude-3.7-sonnet',
  'google/gemini-2.5-flash',
  'deepseek/deepseek-chat',
];

export function AiGatewaySection({
  client,
  settings,
  aiApiKey,
  onChange,
  onChangeApiKey,
  onRevokeApiKey,
}: AiGatewaySectionProps) {
  const [testing, setTesting] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [testResult, setTestResult] = useState<TestAiResponse | null>(null);

  const activePreset = PROVIDER_PRESETS.find((p) => p.id === settings.ai_provider) ?? PROVIDER_PRESETS[0]!;

  const handleProviderChange = (provider: AiProviderId) => {
    const preset = PROVIDER_PRESETS.find((p) => p.id === provider);
    onChange({
      ai_provider: provider,
      ai_base_url: preset && provider !== 'custom' ? preset.defaultBaseUrl : settings.ai_base_url,
      ai_model: preset && !settings.ai_model ? preset.defaultModel : settings.ai_model,
    });
    setTestResult(null);
  };

  const handleRevoke = async () => {
    setRevoking(true);
    try {
      await onRevokeApiKey();
      setTestResult(null);
    } finally {
      setRevoking(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await client.post<TestAiResponse>('/ai/test', {});
      setTestResult(res);
    } catch {
      setTestResult({
        ok: false,
        message: 'Failed to reach /ai/test endpoint. Save Settings first if you just entered a new key.',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <section className="rgmx-ed-card" style={{ marginBottom: 16 }}>
      <div className="rgmx-ed-row rgmx-ed-row--between">
        <h2>AI Gateway (BYOK &amp; Built-in Editor Chat)</h2>
        <button
          type="button"
          className="button"
          disabled={testing || !settings.ai_api_key_configured}
          onClick={() => void handleTest()}
        >
          {testing ? 'Testing...' : 'Test AI Connection'}
        </button>
      </div>

      <p className="rgmx-ed-muted" style={{ margin: 0 }}>
        {activePreset.note}
      </p>

      {testResult && (
        <p
          className={`rgmx-ed-status ${testResult.ok ? 'rgmx-ed-status--ok' : 'rgmx-ed-status--err'}`}
          style={{ margin: 0 }}
        >
          {testResult.ok ? '✓ ' : '⚠ '}
          {testResult.message}
        </p>
      )}

      <label className="rgmx-ed-field">
        <span>Provider Preset</span>
        <select
          value={settings.ai_provider}
          onChange={(e) => handleProviderChange(e.target.value as AiProviderId)}
        >
          {PROVIDER_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.label}
            </option>
          ))}
        </select>
      </label>

      <div className="rgmx-ed-two-col" style={{ gap: 12 }}>
        <label className="rgmx-ed-field">
          <span>Base URL (OpenAI-compatible)</span>
          <input
            type="url"
            value={settings.ai_base_url}
            placeholder={activePreset.defaultBaseUrl || 'https://your-gateway.example/v1'}
            onChange={(e) => onChange({ ai_base_url: e.target.value })}
            style={{ width: '100%', fontFamily: 'monospace' }}
          />
        </label>
        <label className="rgmx-ed-field">
          <span>Model ID</span>
          <input
            type="text"
            list="rgmx-ai-model-suggestions"
            value={settings.ai_model}
            placeholder={activePreset.defaultModel}
            onChange={(e) => onChange({ ai_model: e.target.value })}
            style={{ width: '100%', fontFamily: 'monospace' }}
          />
          <datalist id="rgmx-ai-model-suggestions">
            {MODEL_SUGGESTIONS.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </label>
      </div>

      <label className="rgmx-ed-field">
        <span>
          API Key{' '}
          {settings.ai_api_key_configured
            ? `(configured: ${settings.ai_api_key_hint || 'saved'} — leave blank to keep)`
            : '(not set)'}
        </span>
        <div className="rgmx-ed-row">
          <input
            type="password"
            autoComplete="off"
            value={aiApiKey}
            placeholder={settings.ai_api_key_configured ? '•••••••••••• (leave blank to keep)' : 'Paste your OpenAI-compatible API key'}
            onChange={(e) => onChangeApiKey(e.target.value)}
            style={{ flex: 1, fontFamily: 'monospace' }}
          />
          <button
            type="button"
            className="button"
            disabled={!settings.ai_api_key_configured || revoking}
            onClick={() => void handleRevoke()}
          >
            {revoking ? 'Revoking...' : 'Revoke Key'}
          </button>
        </div>
        <small style={{ color: '#64748b' }}>
          Encrypted at rest in WordPress options (libsodium / AES-256-GCM with WP salts). Never exposed to browser JS.
          {aiApiKey.trim() !== '' && (
            <>
              {' '}
              Click <strong>Save Settings</strong> below to activate.
            </>
          )}
        </small>
      </label>

      <label className="rgmx-ed-toggle">
        <input
          type="checkbox"
          checked={settings.ai_auto_execute}
          onChange={(e) => onChange({ ai_auto_execute: e.target.checked })}
        />
        Auto-execute Ragnamox MCP tool calls inside the editor AI chat panel (browser session memory only)
      </label>
    </section>
  );
}
