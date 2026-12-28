import { useEffect, useRef, useState } from 'react';
import { MagnifyingGlassIcon } from '@radix-ui/react-icons';
import { useEditorStore } from '../store/useEditorStore';
import type { ElementSchema } from '@shared/element';
import type { RagnamoxApiClient } from '@shared/apiClient';
import { PageSwitcher } from './PageSwitcher';
import { RagnamoxLogo } from './RagnamoxLogo';
import { LightModePrankButton } from './LightModePrankButton';
import {
  DeviceIcon,
  IconArrowLeft,
  IconExternal,
  IconPalette,
  IconRedo,
  IconSave,
  IconSync,
  IconUndo,
} from './EditorIcons';

interface TopbarProps {
  client: RagnamoxApiClient;
  schemas: ElementSchema[];
  adminUrl: string;
  viewUrl: string;
  globalStylesOpen: boolean;
  pageSwitcherOpen: boolean;
  onTogglePageSwitcher: () => void;
  onClosePageSwitcher: () => void;
  onToggleGlobalStyles: () => void;
  onOpenRevisions: () => void;
  onOpenPageSettings: () => void;
  onSave: () => void;
  onReloadFromServer: () => void;
  onRequestExit?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  onNotify: (kind: 'ok' | 'error', text: string) => void;
}

export function Topbar({
  client,
  adminUrl,
  viewUrl,
  globalStylesOpen,
  pageSwitcherOpen,
  onTogglePageSwitcher,
  onClosePageSwitcher,
  onToggleGlobalStyles,
  onOpenRevisions,
  onOpenPageSettings,
  onSave,
  onReloadFromServer,
  onRequestExit,
  onNotify,
}: TopbarProps) {
  const activeBreakpoint = useEditorStore((s) => s.activeBreakpoint);
  const globalStyles = useEditorStore((s) => s.globalStyles);
  const breakpoints = globalStyles.breakpoints;
  const setGlobalStyles = useEditorStore((s) => s.setGlobalStyles);
  const dirty = useEditorStore((s) => s.dirty);
  const saving = useEditorStore((s) => s.saving);
  const canUndo = useEditorStore((s) => s.historyPast.length > 0);
  const canRedo = useEditorStore((s) => s.historyFuture.length > 0);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const setActiveBreakpoint = useEditorStore((s) => s.setActiveBreakpoint);

  const [bpOpen, setBpOpen] = useState(false);
  const [bpLabel, setBpLabel] = useState('');
  const [bpWidth, setBpWidth] = useState('1280');
  const bpWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!bpOpen) return;
    const onDown = (e: MouseEvent) => {
      if (bpWrapRef.current && !bpWrapRef.current.contains(e.target as Node)) setBpOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBpOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [bpOpen]);

  const handleAddBreakpoint = () => {
    const label = bpLabel.trim();
    const width = Math.round(Number(bpWidth));
    if (!label || Number.isNaN(width) || width < 240 || width > 4000) {
      onNotify('error', 'Enter a breakpoint name and width between 240–4000 px.');
      return;
    }
    const baseKey = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || `bp_${width}`;
    const key = breakpoints.some((b) => b.key === baseKey) ? `${baseKey}_${width}` : baseKey;
    const icon = width <= 560 ? 'mobile' : width <= 960 ? 'tablet' : 'desktop';
    const next = [...breakpoints, { key, label, width, isBase: false, icon }];
    setGlobalStyles({ ...globalStyles, breakpoints: next });
    setActiveBreakpoint(key);
    setBpLabel('');
    setBpOpen(false);
    onNotify('ok', `Breakpoint "${label}" (${width}px) added. Click Save to persist.`);
  };

  const handleRemoveBreakpoint = (key: string) => {
    const next = breakpoints.filter((b) => b.key !== key);
    setGlobalStyles({ ...globalStyles, breakpoints: next });
    if (activeBreakpoint === key) {
      setActiveBreakpoint(next.find((b) => b.isBase)?.key ?? next[0]?.key ?? 'desktop');
    }
  };

  return (
    <header className="rgmx-ed-topbar">
      <div className="rgmx-ed-topbar__group">
        <a href={adminUrl} onClick={onRequestExit} className="rgmx-ed-icon-tool" title="Back to WordPress Dashboard" aria-label="Dashboard">
          <IconArrowLeft size={15} />
        </a>
        <span className="rgmx-ed-tb-brand" title="Ragnamox Builder" style={{ background: 'transparent', padding: 0 }}>
          <RagnamoxLogo size={22} />
        </span>
        <span className="rgmx-ed-tb-divider" />
        <button
          type="button"
          className={`rgmx-ed-icon-tool ${globalStylesOpen ? 'is-accent' : ''}`}
          onClick={onToggleGlobalStyles}
          title={globalStylesOpen ? 'Back to Page Editor (Esc)' : 'Global Styles Design System'}
          aria-label={globalStylesOpen ? 'Back to Page Editor' : 'Global Styles'}
        >
          <IconPalette size={15} />
        </button>
        <button
          type="button"
          className="rgmx-ed-icon-tool"
          onClick={onOpenPageSettings}
          title="Page SEO, Open Graph, JSON-LD & Performance"
          aria-label="SEO Settings"
        >
          <MagnifyingGlassIcon width={14} height={14} aria-hidden />
        </button>
        <span className="rgmx-ed-tb-divider" />
        <PageSwitcher
          open={pageSwitcherOpen}
          client={client}
          onToggle={onTogglePageSwitcher}
          onClose={onClosePageSwitcher}
          onNotify={onNotify}
        />
      </div>

      <div ref={bpWrapRef} className="rgmx-ed-topbar__group rgmx-ed-tb-devices" role="group" aria-label="Responsive breakpoints">
        {breakpoints.map((bp) => (
          <button
            key={bp.key}
            type="button"
            className={`rgmx-ed-icon-tool ${activeBreakpoint === bp.key ? 'is-active' : ''}`}
            onClick={() => setActiveBreakpoint(bp.key)}
            title={`${bp.label} (${bp.width}px)`}
            aria-label={bp.label}
          >
            <DeviceIcon bpKey={bp.icon || bp.key} size={15} />
          </button>
        ))}
        <button
          type="button"
          className={`rgmx-ed-icon-tool ${bpOpen ? 'is-active' : ''}`}
          onClick={() => setBpOpen((v) => !v)}
          title="Add custom breakpoint"
          aria-label="Add custom breakpoint"
          aria-expanded={bpOpen}
        >
          +
        </button>

        {bpOpen && (
          <div className="rgmx-bp-popover" role="dialog" aria-label="Custom breakpoints">
            <div className="rgmx-bp-popover__head">Custom Breakpoint</div>
            <div className="rgmx-bp-popover__row">
              <input
                value={bpLabel}
                onChange={(e) => setBpLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddBreakpoint();
                  }
                }}
                placeholder="Name (e.g. Laptop)"
              />
              <input
                type="number"
                min={240}
                max={4000}
                value={bpWidth}
                onChange={(e) => setBpWidth(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddBreakpoint();
                  }
                }}
                placeholder="px"
                style={{ width: 70, flex: '0 0 70px' }}
              />
              <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={handleAddBreakpoint}>
                Add
              </button>
            </div>
            {breakpoints.some((b) => !b.isBase && !['tablet', 'mobile', 'desktop'].includes(b.key)) && (
              <div className="rgmx-bp-list">
                {breakpoints
                  .filter((b) => !b.isBase && !['tablet', 'mobile', 'desktop'].includes(b.key))
                  .map((b) => (
                    <div key={b.key} className="rgmx-bp-item">
                      <span>{b.label} <small>{b.width}px</small></span>
                      <button type="button" onClick={() => handleRemoveBreakpoint(b.key)} title={`Remove ${b.label}`}>×</button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="rgmx-ed-topbar__group">
        <button type="button" className="rgmx-ed-icon-tool" onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)" aria-label="Undo">
          <IconUndo size={14} />
        </button>
        <button type="button" className="rgmx-ed-icon-tool" onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo">
          <IconRedo size={14} />
        </button>
        <span className="rgmx-ed-tb-divider" />
        <button type="button" className="rgmx-ed-tb-btn" onClick={onOpenRevisions} title="Revisions & Snapshots">
          <span>History</span>
        </button>
        <button type="button" className="rgmx-ed-icon-tool" onClick={onReloadFromServer} title="Sync changes made by AI Agent (MCP)" aria-label="Sync MCP">
          <IconSync size={14} />
        </button>
        <LightModePrankButton onNotify={onNotify} />
        <a
          href={viewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rgmx-ed-icon-tool"
          title="Open live page in new tab"
          aria-label="View Live Page"
        >
          <IconExternal size={14} />
        </a>
        <button type="button" className={`rgmx-ed-tb-save ${dirty ? 'is-dirty' : ''}`} onClick={onSave} disabled={saving} title="Save (Ctrl+S)">
          <IconSave size={13} />
          <span>{saving ? 'Saving' : dirty ? 'Save *' : 'Saved'}</span>
        </button>
      </div>
    </header>
  );
}
