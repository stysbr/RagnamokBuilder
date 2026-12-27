import type { RagnamokApiClient } from '@shared/apiClient';
import { useEditorStore } from '../store/useEditorStore';
import { PageSwitcher } from './PageSwitcher';
import { RagnamokLogo } from './RagnamokLogo';
import {
  IconArrowLeft,
  IconContent,
  IconExternal,
  IconRedo,
  IconSave,
  IconUndo,
} from './EditorIcons';

interface ClientTopbarProps {
  client: RagnamokApiClient;
  adminUrl: string;
  viewUrl: string;
  pageSwitcherOpen: boolean;
  drawerOpen: boolean;
  onTogglePageSwitcher: () => void;
  onClosePageSwitcher: () => void;
  onToggleDrawer: () => void;
  onSave: () => void;
  onRequestExit?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  onNotify: (kind: 'ok' | 'error', text: string) => void;
}

export function ClientTopbar({
  client,
  adminUrl,
  viewUrl,
  pageSwitcherOpen,
  drawerOpen,
  onTogglePageSwitcher,
  onClosePageSwitcher,
  onToggleDrawer,
  onSave,
  onRequestExit,
  onNotify,
}: ClientTopbarProps) {
  const dirty = useEditorStore((s) => s.dirty);
  const saving = useEditorStore((s) => s.saving);
  const canUndo = useEditorStore((s) => s.historyPast.length > 0);
  const canRedo = useEditorStore((s) => s.historyFuture.length > 0);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);

  const handleBackClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onRequestExit) {
      onRequestExit(e);
      return;
    }
    if (dirty && !window.confirm('You have unsaved changes. Leave now?')) {
      e.preventDefault();
    }
  };

  return (
    <header className="rgm-ed-topbar rgm-client-topbar">
      <div className="rgm-ed-topbar__group">
        <a
          href={adminUrl}
          onClick={handleBackClick}
          className="rgm-ed-icon-tool"
          title="Back to WordPress Dashboard"
          aria-label="Dashboard"
        >
          <IconArrowLeft size={15} />
        </a>
        <span className="rgm-ed-tb-brand" title="Ragnamok Content Editor" style={{ background: 'transparent', padding: 0 }}>
          <RagnamokLogo size={22} />
        </span>
        <span className="rgm-ed-tb-divider" />
        <PageSwitcher
          open={pageSwitcherOpen}
          client={client}
          onToggle={onTogglePageSwitcher}
          onClose={onClosePageSwitcher}
          onNotify={onNotify}
        />
        <span className="rgm-client-pill">Content Mode</span>
      </div>

      <div className="rgm-ed-topbar__group">
        <button
          type="button"
          className={`rgm-ed-tb-btn ${drawerOpen ? 'is-active' : ''}`}
          onClick={onToggleDrawer}
          title="Open content list (helpful for tabs, accordions & popups)"
        >
          <IconContent size={13} />
          <span>Content List</span>
        </button>
        <button
          type="button"
          className="rgm-ed-icon-tool"
          onClick={undo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
        >
          <IconUndo size={14} />
        </button>
        <button
          type="button"
          className="rgm-ed-icon-tool"
          onClick={redo}
          disabled={!canRedo}
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo"
        >
          <IconRedo size={14} />
        </button>
        <a
          href={viewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rgm-ed-icon-tool"
          title="View live page"
          aria-label="View Live Page"
        >
          <IconExternal size={14} />
        </a>
        <button
          type="button"
          className={`rgm-ed-tb-save ${dirty ? 'is-dirty' : ''}`}
          onClick={onSave}
          disabled={saving}
          title="Save changes (Ctrl+S)"
        >
          <IconSave size={13} />
          <span>{saving ? 'Saving...' : dirty ? 'Save *' : 'Saved'}</span>
        </button>
      </div>
    </header>
  );
}
