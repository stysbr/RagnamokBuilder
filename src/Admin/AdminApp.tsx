import { useEffect, useState } from 'react';
import { RagnamoxApiClient } from '@shared/apiClient';
import { AiGatewaySection } from './AiGatewaySection';
import { DashboardPage } from './DashboardPage';
import { McpTokenSection } from './McpTokenSection';
import { SubmissionsPage } from './SubmissionsPage';
import { ToolsPage } from './ToolsPage';
import type { AdminBootData, RagnamoxSettings, SettingsUpdatePayload } from './types';

type SettingsTab = 'general' | 'performance' | 'seo-a11y' | 'custom-code' | 'ai-mcp' | 'tools' | 'system-info';

const SETTINGS_TABS: Array<{ id: SettingsTab; label: string }> = [
  { id: 'general', label: 'General' },
  { id: 'performance', label: 'Performance' },
  { id: 'seo-a11y', label: 'SEO & A11y' },
  { id: 'custom-code', label: 'Custom Code' },
  { id: 'ai-mcp', label: 'AI & MCP' },
  { id: 'tools', label: 'Tools & Export' },
  { id: 'system-info', label: 'System Info' },
];

interface SaveResponse {
  saved: boolean;
  settings: RagnamoxSettings;
}

function getInitialTab(): SettingsTab {
  const hash = window.location.hash.replace(/^#/, '');
  return SETTINGS_TABS.some((t) => t.id === hash) ? (hash as SettingsTab) : 'general';
}

export function AdminApp({ bootData }: { bootData: AdminBootData }) {
  const screen = bootData.screen ?? 'settings';
  const [settings, setSettings] = useState<RagnamoxSettings>(bootData.settings);
  const [activeTab, setActiveTab] = useState<SettingsTab>(getInitialTab);
  const [mcpToken, setMcpToken] = useState('');
  const [aiApiKey, setAiApiKey] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [copiedReport, setCopiedReport] = useState(false);
  const [client] = useState(() => new RagnamoxApiClient({ restUrl: bootData.restUrl, nonce: bootData.nonce }));

  useEffect(() => {
    if (screen === 'settings') {
      const onHash = () => setActiveTab(getInitialTab());
      window.addEventListener('hashchange', onHash);
      return () => window.removeEventListener('hashchange', onHash);
    }
    return undefined;
  }, [screen]);

  const selectTab = (tab: SettingsTab) => {
    setActiveTab(tab);
    window.history.replaceState(null, '', `#${tab}`);
  };

  const togglePostType = (slug: string) => {
    setSettings((prev) => {
      const exists = prev.post_types.includes(slug);
      return {
        ...prev,
        post_types: exists ? prev.post_types.filter((item) => item !== slug) : [...prev.post_types, slug],
      };
    });
  };

  const handleSave = async () => {
    setStatus('saving');
    try {
      const payload: SettingsUpdatePayload = {
        ...settings,
        ...(mcpToken.trim() !== '' ? { mcp_token: mcpToken.trim() } : {}),
        ...(aiApiKey.trim() !== '' ? { ai_api_key: aiApiKey.trim() } : {}),
      };
      const result = await client.post<SaveResponse>('/settings', payload);
      setSettings(result.settings);
      setMcpToken('');
      setAiApiKey('');
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  };

  const handleRevokeToken = async () => {
    setStatus('saving');
    try {
      const result = await client.post<SaveResponse>('/settings', { mcp_token_revoke: true });
      setSettings(result.settings);
      setMcpToken('');
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  };

  const handleRevokeAiKey = async () => {
    setStatus('saving');
    try {
      const result = await client.post<SaveResponse>('/settings', { ai_api_key_revoke: true });
      setSettings(result.settings);
      setAiApiKey('');
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  };

  const copySystemReport = async () => {
    const info = bootData.systemInfo;
    const stats = bootData.stats;
    const report = [
      '## Ragnamox Builder System Report',
      `- Theme: ${info.theme_name} v${info.theme_version} (GPL-2.0-or-later)`,
      `- PHP: ${info.php_version}`,
      `- WordPress: ${info.wordpress_version}`,
      `- WooCommerce: ${info.woocommerce_active ? 'Active' : 'Inactive'}`,
      `- Memory Limit: ${info.memory_limit}`,
      `- Debug Mode: ${info.debug_mode ? 'Enabled' : 'Disabled'}`,
      `- Pages Built: ${stats?.pages_built ?? 0}`,
      `- Templates: ${stats?.templates_count ?? 0}`,
      `- Components: ${stats?.components_count ?? 0}`,
      `- Submissions: ${stats?.submissions_count ?? 0}`,
      `- SEO Plugin: ${bootData.seoPlugin || 'None (Built-in)'}`,
      `- Uploads Writable: ${stats?.uploads_writable ? 'Yes' : 'No'}`,
      `- External License Calls: None`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(report);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 1800);
    } catch {
      setCopiedReport(false);
    }
  };

  const pageTitle =
    screen === 'dashboard'
      ? 'Ragnamox Dashboard'
      : screen === 'submissions'
        ? 'Form Submissions'
        : screen === 'tools'
          ? 'Tools & Export'
          : 'Ragnamox Settings';

  return (
    <div className="rgmx-ed-admin">
      <header className="rgmx-ed-admin__header">
        <div className="rgmx-ed-admin__title">
          {bootData.brandMarkUrl && (
            <img
              src={bootData.brandMarkUrl}
              alt="Ragnamox"
              width={32}
              height={32}
              style={{ display: 'block', borderRadius: 7 }}
            />
          )}
          <h1>{pageTitle}</h1>
          <span className="rgmx-ed-badge">v{bootData.systemInfo.theme_version} · Open Source · GPL-2.0</span>
        </div>
        {bootData.adminUrls?.openBuilder && screen !== 'dashboard' && (
          <div className="rgmx-ed-row">
            {bootData.adminUrls.globalStyles && (
              <a className="button" href={bootData.adminUrls.globalStyles}>
                Global Styles
              </a>
            )}
            <a className="button button-primary" href={bootData.adminUrls.openBuilder}>
              Open Visual Builder
            </a>
          </div>
        )}
      </header>

      {screen === 'dashboard' && <DashboardPage bootData={bootData} />}
      {screen === 'submissions' && <SubmissionsPage client={client} />}
      {screen === 'tools' && <ToolsPage client={client} initialStats={bootData.stats} />}

      {screen === 'settings' && (
        <>
          <nav className="rgmx-ed-tabs" aria-label="Settings sections">
            {SETTINGS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`rgmx-ed-tab ${activeTab === tab.id ? 'is-active' : ''}`}
                onClick={() => selectTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {activeTab === 'general' && (
            <section className="rgmx-ed-card">
              <h2>General &amp; Builder Access</h2>
              <p className="rgmx-ed-muted" style={{ margin: 0 }}>
                Choose which public post types can be edited inside Ragnamox Visual Builder.
              </p>
              <div className="rgmx-ed-checks">
                {bootData.availablePostTypes.map((pt) => (
                  <label key={pt.slug}>
                    <input
                      type="checkbox"
                      checked={settings.post_types.includes(pt.slug)}
                      onChange={() => togglePostType(pt.slug)}
                    />
                    {pt.label} ({pt.slug})
                  </label>
                ))}
              </div>
              <hr className="rgmx-ed-hr" />
              <label className="rgmx-ed-toggle">
                <input
                  type="checkbox"
                  checked={settings.enable_dynamic_php}
                  onChange={(e) => setSettings((p) => ({ ...p, enable_dynamic_php: e.target.checked }))}
                />
                Allow Signed Dynamic PHP in Code Element
              </label>
              <label className="rgmx-ed-toggle">
                <input
                  type="checkbox"
                  checked={settings.client_mode_enabled}
                  onChange={(e) => setSettings((p) => ({ ...p, client_mode_enabled: e.target.checked }))}
                />
                Enable Client Mode (Content-Only Editing — hides layout, style &amp; motion panels and locks structure server-side)
              </label>
              <label className="rgmx-ed-toggle">
                <input
                  type="checkbox"
                  checked={settings.maintenance_mode}
                  onChange={(e) => setSettings((p) => ({ ...p, maintenance_mode: e.target.checked }))}
                />
                Enable Maintenance Mode (HTTP 503 for guests)
              </label>
            </section>
          )}

          {activeTab === 'performance' && (
            <section className="rgmx-ed-card">
              <h2>CSS &amp; Performance</h2>
              <label className="rgmx-ed-field">
                <span>CSS Output Mode</span>
                <select
                  value={settings.css_output_mode}
                  onChange={(e) =>
                    setSettings((p) => ({ ...p, css_output_mode: e.target.value === 'inline' ? 'inline' : 'external' }))
                  }
                >
                  <option value="external">External CSS File (Cached)</option>
                  <option value="inline">Inline Style Tag</option>
                </select>
              </label>
              <label className="rgmx-ed-toggle">
                <input
                  type="checkbox"
                  checked={settings.enable_cascade_layers}
                  onChange={(e) => setSettings((p) => ({ ...p, enable_cascade_layers: e.target.checked }))}
                />
                Use CSS Cascade Layers (<code>@layer ragnamox</code>)
              </label>
              <label className="rgmx-ed-toggle">
                <input
                  type="checkbox"
                  checked={settings.disable_emojis}
                  onChange={(e) => setSettings((p) => ({ ...p, disable_emojis: e.target.checked }))}
                />
                Disable WordPress Emojis
              </label>
              <label className="rgmx-ed-toggle">
                <input
                  type="checkbox"
                  checked={settings.disable_wp_embed}
                  onChange={(e) => setSettings((p) => ({ ...p, disable_wp_embed: e.target.checked }))}
                />
                Disable <code>wp-embed</code> Script
              </label>
              <label className="rgmx-ed-toggle">
                <input
                  type="checkbox"
                  checked={settings.disable_jquery_migrate}
                  onChange={(e) => setSettings((p) => ({ ...p, disable_jquery_migrate: e.target.checked }))}
                />
                Disable <code>jQuery Migrate</code> on Frontend
              </label>
              <label className="rgmx-ed-toggle">
                <input
                  type="checkbox"
                  checked={settings.disable_google_fonts}
                  onChange={(e) => setSettings((p) => ({ ...p, disable_google_fonts: e.target.checked }))}
                />
                Disable Remote Google Fonts (Self-Host / Privacy Mode)
              </label>
              <label className="rgmx-ed-toggle">
                <input
                  type="checkbox"
                  checked={settings.preload_custom_fonts}
                  onChange={(e) => setSettings((p) => ({ ...p, preload_custom_fonts: e.target.checked }))}
                />
                Preload Self-Hosted Custom Fonts (<code>rel="preload"</code>)
              </label>
              <label className="rgmx-ed-toggle">
                <input
                  type="checkbox"
                  checked={settings.disable_lazy_load}
                  onChange={(e) => setSettings((p) => ({ ...p, disable_lazy_load: e.target.checked }))}
                />
                Disable Global Image Lazy Loading (force <code>loading="eager"</code>)
              </label>
            </section>
          )}

          {activeTab === 'seo-a11y' && (
            <section className="rgmx-ed-card">
              <h2>SEO &amp; Accessibility</h2>
              {bootData.seoPlugin && (
                <div className="rgmx-ed-notice">
                  Detected <strong>{bootData.seoPlugin}</strong> — built-in SEO tags automatically step aside to prevent duplicate meta output.
                </div>
              )}
              <p className="rgmx-ed-muted" style={{ margin: 0 }}>
                Built-in tags automatically step aside when Rank Math, Yoast SEO, or SEOPress is active.
              </p>
              <label className="rgmx-ed-toggle">
                <input
                  type="checkbox"
                  checked={settings.enable_seo_meta}
                  onChange={(e) => setSettings((p) => ({ ...p, enable_seo_meta: e.target.checked }))}
                />
                Enable Built-in SEO Meta Tags (Title, Description, Robots, Canonical)
              </label>
              <label className="rgmx-ed-toggle">
                <input
                  type="checkbox"
                  checked={settings.enable_open_graph}
                  onChange={(e) => setSettings((p) => ({ ...p, enable_open_graph: e.target.checked }))}
                />
                Enable Open Graph &amp; Twitter Card Tags
              </label>
              <label className="rgmx-ed-toggle">
                <input
                  type="checkbox"
                  checked={settings.enable_skip_links}
                  onChange={(e) => setSettings((p) => ({ ...p, enable_skip_links: e.target.checked }))}
                />
                Enable Accessible Skip Link (<code>Skip to content</code>)
              </label>
            </section>
          )}

          {activeTab === 'custom-code' && (
            <section className="rgmx-ed-card">
              <h2>Custom Code (Head &amp; Footer)</h2>
              <label className="rgmx-ed-field">
                <span>Custom Head Code (<code>wp_head</code>)</span>
                <textarea
                  rows={5}
                  value={settings.custom_head_code}
                  onChange={(e) => setSettings((p) => ({ ...p, custom_head_code: e.target.value }))}
                  style={{ width: '100%', fontFamily: 'monospace' }}
                />
              </label>
              <label className="rgmx-ed-field">
                <span>Custom Footer Code (<code>wp_footer</code>)</span>
                <textarea
                  rows={5}
                  value={settings.custom_footer_code}
                  onChange={(e) => setSettings((p) => ({ ...p, custom_footer_code: e.target.value }))}
                  style={{ width: '100%', fontFamily: 'monospace' }}
                />
              </label>
            </section>
          )}

          {activeTab === 'ai-mcp' && (
            <>
              <AiGatewaySection
                client={client}
                settings={settings}
                aiApiKey={aiApiKey}
                onChange={(patch) => setSettings((p) => ({ ...p, ...patch }))}
                onChangeApiKey={setAiApiKey}
                onRevokeApiKey={handleRevokeAiKey}
              />
              <McpTokenSection
                client={client}
                restUrl={bootData.restUrl}
                settings={settings}
                mcpToken={mcpToken}
                onChangeEnabled={(enabled) => setSettings((p) => ({ ...p, enable_mcp_server: enabled }))}
                onChangeToken={setMcpToken}
                onRevokeToken={handleRevokeToken}
              />
            </>
          )}

          {activeTab === 'tools' && <ToolsPage client={client} initialStats={bootData.stats} />}

          {activeTab === 'system-info' && (
            <section className="rgmx-ed-card">
              <div className="rgmx-ed-row rgmx-ed-row--between">
                <h2>System Info</h2>
                <button type="button" className="button" onClick={() => void copySystemReport()}>
                  {copiedReport ? 'Copied Markdown' : 'Copy System Report'}
                </button>
              </div>
              <dl className="rgmx-ed-kv">
                <div>
                  <dt>Theme</dt>
                  <dd>
                    {bootData.systemInfo.theme_name} v{bootData.systemInfo.theme_version}
                  </dd>
                </div>
                <div>
                  <dt>PHP Version</dt>
                  <dd>{bootData.systemInfo.php_version}</dd>
                </div>
                <div>
                  <dt>WordPress Version</dt>
                  <dd>{bootData.systemInfo.wordpress_version}</dd>
                </div>
                <div>
                  <dt>WooCommerce</dt>
                  <dd>{bootData.systemInfo.woocommerce_active ? 'Active' : 'Inactive'}</dd>
                </div>
                <div>
                  <dt>Memory Limit</dt>
                  <dd>{bootData.systemInfo.memory_limit}</dd>
                </div>
                <div>
                  <dt>WP Debug</dt>
                  <dd>{bootData.systemInfo.debug_mode ? 'Enabled' : 'Disabled'}</dd>
                </div>
                <div>
                  <dt>External License Calls</dt>
                  <dd className="rgmx-ed-status--ok">None (100% Local / Open Source)</dd>
                </div>
              </dl>
            </section>
          )}

          {activeTab !== 'tools' && (
            <div className="rgmx-ed-save-bar">
              <button type="button" className="button button-primary" onClick={handleSave} disabled={status === 'saving'}>
                {status === 'saving' ? 'Saving...' : 'Save Settings'}
              </button>
              {status === 'saved' && <span className="rgmx-ed-status rgmx-ed-status--ok">Settings saved.</span>}
              {status === 'error' && <span className="rgmx-ed-status rgmx-ed-status--err">Failed to save settings.</span>}
            </div>
          )}
        </>
      )}
    </div>
  );
}
