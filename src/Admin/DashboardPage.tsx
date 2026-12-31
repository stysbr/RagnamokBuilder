import { useEffect, useState } from 'react';
import { ExternalLinkIcon, HeartIcon } from '@radix-ui/react-icons';
import { RagnamoxApiClient } from '@shared/apiClient';
import type { AdminBootData } from './types';

const SUPPORT_LINKS = [
  {
    id: 'kofi',
    label: 'Support on Ko-fi',
    href: 'https://ko-fi.com/mohalfan',
  },
  {
    id: 'trakteer',
    label: 'Support on Trakteer',
    href: 'https://trakteer.id/mohalfan',
  },
] as const;

const SUPPORT_CLIENT_COPY =
  'Ragnamox Builder is free and open-source software (GPL-2.0). If you would like to support ongoing development, you can contribute via Ko-fi or Trakteer.';

const SUPPORT_QUIPS = [
  'No license keys, no locked features, no "Pro" badge nagging you. If Ragnamox saved you a subscription, buy the dev a coffee.',
  'Built for free, powered by caffeine and questionable sleep habits. Tips are optional—bug reports without steps to reproduce are not.',
  'Your client paid you. Ragnamox charged you $0. We both know how this math works.',
] as const;

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DashboardPage({ bootData }: { bootData: AdminBootData }) {
  const stats = bootData.stats;
  const urls = bootData.adminUrls;
  const mcpReady = bootData.settings.enable_mcp_server && bootData.settings.mcp_token_configured;
  const aiReady = bootData.settings.ai_api_key_configured;
  const [copiedMcpPrompt, setCopiedMcpPrompt] = useState(false);

  const handleCopyMcpPrompt = async () => {
    const mcpEndpoint = `${bootData.restUrl.replace(/\/$/, '')}/mcp`;
    const prompt = [
      'Install and connect the Ragnamox Builder MCP server (`rgmx-mcp`) using Streamable HTTP directly.',
      `- Name: rgmx-mcp`,
      `- Transport: Streamable HTTP (type: "http")`,
      `- URL: ${mcpEndpoint}`,
      '- Header: Authorization: Bearer <PASTE_YOUR_RAGNAMOX_MCP_TOKEN>',
      '',
      'Widget & style rule: Always call `get_elements_schema`, `get_global_styles`, and `list_components` first. Prefer native Ragnamox widgets, `_`-prefixed style keys, CSS variables, and components. Put any custom CSS in `_cssCustom` so it shows in the Custom CSS panel.',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedMcpPrompt(true);
      setTimeout(() => setCopiedMcpPrompt(false), 1800);
    } catch {
      setCopiedMcpPrompt(false);
    }
  };
  const showJokes = !bootData.clientModeEnabled;
  const [joke, setJoke] = useState(bootData.joke ?? '');
  const [refreshingJoke, setRefreshingJoke] = useState(false);
  const [supportQuip] = useState(
    () => SUPPORT_QUIPS[Math.floor(Math.random() * SUPPORT_QUIPS.length)] ?? SUPPORT_QUIPS[0],
  );

  useEffect(() => {
    if (!showJokes || !bootData.jokesNeedsRefresh) return;
    const client = new RagnamoxApiClient({ restUrl: bootData.restUrl, nonce: bootData.nonce });
    const run = () => {
      void client
        .post<{ ok: boolean; jokes?: string[] }>('/personality/jokes/refresh', {})
        .then((res) => {
          if (res.ok && Array.isArray(res.jokes) && res.jokes.length > 0) {
            const list = res.jokes;
            setJoke((prev) => list[Math.floor(Math.random() * list.length)] ?? prev);
          }
        })
        .catch(() => undefined);
    };
    const timer = window.setTimeout(run, 1200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showJokes, bootData.jokesNeedsRefresh]);

  const handleRefreshJoke = async () => {
    if (!showJokes || refreshingJoke) return;
    setRefreshingJoke(true);
    try {
      const client = new RagnamoxApiClient({ restUrl: bootData.restUrl, nonce: bootData.nonce });
      const res = await client.post<{ ok: boolean; jokes?: string[] }>('/personality/jokes/refresh', { force: true });
      if (Array.isArray(res.jokes) && res.jokes.length > 0) {
        setJoke(res.jokes[Math.floor(Math.random() * res.jokes.length)] ?? '');
      }
    } catch {
      // Ignore offline errors quietly.
    } finally {
      setRefreshingJoke(false);
    }
  };

  const cards = [
    {
      label: 'Pages Built',
      value: stats?.pages_built ?? 0,
      hint: 'Using Visual Builder',
      href: urls?.openBuilder,
    },
    {
      label: 'Templates',
      value: stats?.templates_count ?? 0,
      hint: 'Header, footer, popup, archive',
      href: urls?.templates,
    },
    {
      label: 'Components',
      value: stats?.components_count ?? 0,
      hint: 'Reusable design blocks',
      href: urls?.openBuilder,
    },
    {
      label: 'Submissions',
      value: stats?.submissions_count ?? 0,
      hint: 'Saved atomic form entries',
      href: urls?.submissions,
    },
  ];

  const checklist = [
    {
      done: (stats?.pages_built ?? 0) > 0,
      title: 'Build your first page',
      desc: 'Open Visual Builder and compose sections, CSS classes, and GSAP animations.',
      cta: urls?.openBuilder ? { label: 'Open Visual Builder', href: urls.openBuilder } : null,
    },
    {
      done: (stats?.templates_count ?? 0) > 0,
      title: 'Set up global templates',
      desc: 'Create reusable header, footer, or popup templates with display conditions.',
      cta: urls?.newTemplate ? { label: 'Add Template', href: urls.newTemplate } : null,
    },
    {
      done: mcpReady,
      title: 'Connect AI Agent (optional)',
      desc: `Enable the native MCP server (${stats?.mcp_tools_count ?? 27} tools) with a Bearer token.`,
      cta: urls?.settings ? { label: 'Configure AI & MCP', href: `${urls.settings}#ai-mcp` } : null,
    },
  ];

  return (
    <div className="rgmx-ed-stack">
      <div className="rgmx-ed-stats-grid">
        {cards.map((card) => (
          <a key={card.label} className="rgmx-ed-stat-card" href={card.href || '#'}>
            <span className="rgmx-ed-stat-label">{card.label}</span>
            <strong className="rgmx-ed-stat-value">{card.value}</strong>
            <span className="rgmx-ed-stat-hint">{card.hint}</span>
          </a>
        ))}
      </div>

      <section className="rgmx-ed-card">
        <h2>Quick Actions</h2>
        <div className="rgmx-ed-row">
          {urls?.openBuilder && (
            <a className="button button-primary" href={urls.openBuilder}>
              Open Visual Builder
            </a>
          )}
          {urls?.newPage && (
            <a className="button" href={urls.newPage}>
              New Page
            </a>
          )}
          {urls?.newTemplate && (
            <a className="button" href={urls.newTemplate}>
              New Template
            </a>
          )}
          {urls?.globalStyles && (
            <a className="button" href={urls.globalStyles}>
              Global Styles
            </a>
          )}
          {urls?.settings && (
            <a className="button" href={`${urls.settings}#tools`}>
              Tools &amp; Export
            </a>
          )}
          <button type="button" className="button" onClick={() => void handleCopyMcpPrompt()}>
            {copiedMcpPrompt ? 'Copied rgmx-mcp Prompt!' : 'Copy rgmx-mcp Install Prompt'}
          </button>
        </div>
      </section>

      <div className="rgmx-ed-two-col">
        <section className="rgmx-ed-card">
          <h2>Getting Started Checklist</h2>
          <ul className="rgmx-ed-checklist">
            {checklist.map((item) => (
              <li key={item.title} className={item.done ? 'is-done' : ''}>
                <span className="rgmx-ed-check-dot" aria-hidden="true">
                  {item.done ? '✓' : '·'}
                </span>
                <div className="rgmx-ed-check-body">
                  <strong>{item.title}</strong>
                  <span>{item.desc}</span>
                </div>
                {!item.done && item.cta && (
                  <a className="button button-small" href={item.cta.href}>
                    {item.cta.label}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="rgmx-ed-card">
          <h2>Runtime Snapshot</h2>
          <dl className="rgmx-ed-kv">
            <div>
              <dt>Theme</dt>
              <dd>v{bootData.systemInfo.theme_version} · GPL-2.0</dd>
            </div>
            <div>
              <dt>PHP / WordPress</dt>
              <dd>
                PHP {bootData.systemInfo.php_version} · WP {bootData.systemInfo.wordpress_version}
              </dd>
            </div>
            <div>
              <dt>Derived CSS Cache</dt>
              <dd>
                {stats?.css_cache_files ?? 0} file(s) ({formatBytes(stats?.css_cache_bytes ?? 0)})
              </dd>
            </div>
            <div>
              <dt>Uploads Writable</dt>
              <dd className={stats?.uploads_writable ? 'rgmx-ed-status--ok' : 'rgmx-ed-status--err'}>
                {stats?.uploads_writable ? 'Yes' : 'No'}
              </dd>
            </div>
            <div>
              <dt>SEO Mode</dt>
              <dd>{bootData.seoPlugin ? `Delegated to ${bootData.seoPlugin}` : 'Built-in Ragnamox SEO'}</dd>
            </div>
            <div>
              <dt>AI Gateway (BYOK)</dt>
              <dd className={aiReady ? 'rgmx-ed-status--ok' : undefined}>
                {aiReady ? `Connected (${bootData.settings.ai_model || 'configured'})` : 'Not configured'}
              </dd>
            </div>
            <div>
              <dt>MCP Server</dt>
              <dd>{mcpReady ? `Ready (${stats?.mcp_tools_count ?? 27} tools)` : 'Not configured'}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="rgmx-ed-card rgmx-ed-support-card" aria-label="Support Ragnamox Builder">
        <div className="rgmx-ed-support-copy">
          <h2 className="rgmx-ed-support-title">
            <span className="rgmx-ed-support-icon" aria-hidden="true">
              <HeartIcon width={14} height={14} />
            </span>
            <span>Support Ragnamox Builder</span>
            <span className="rgmx-ed-support-pill">Open Source · Free</span>
          </h2>
          <p>{bootData.clientModeEnabled ? SUPPORT_CLIENT_COPY : supportQuip}</p>
        </div>
        <div className="rgmx-ed-support-links">
          {SUPPORT_LINKS.map((link) => (
            <a
              key={link.href}
              className={`rgmx-ed-support-btn rgmx-ed-support-btn--${link.id}`}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>{link.label}</span>
              <ExternalLinkIcon width={13} height={13} aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>

      {showJokes && joke && (
        <section className="rgmx-ed-card rgmx-ed-joke-card">
          <p>{joke}</p>
          <button type="button" className="button button-small" disabled={refreshingJoke} onClick={() => void handleRefreshJoke()}>
            {refreshingJoke ? 'Refreshing...' : 'Another joke'}
          </button>
        </section>
      )}
    </div>
  );
}
