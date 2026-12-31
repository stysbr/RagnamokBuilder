import type { ReusableComponent } from '@shared/component';
import type { ElementNode } from '@shared/element';
import { IconComponent } from './EditorIcons';

interface BuilderBannersProps {
  clientMode: boolean;
  focusedOverlayNode: ElementNode | null;
  editingComponent: ReusableComponent | null;
  onExitFocus: () => void;
  onSaveComponent: () => void;
  onExitComponentEdit: () => void;
}

function FocusViewBanner({ node, onExit }: { node: ElementNode; onExit: () => void }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '6px 14px',
        background: 'rgba(56, 189, 248, 0.12)',
        borderBottom: '1px solid rgba(56, 189, 248, 0.35)',
        color: '#7dd3fc',
        fontSize: 11.5,
        flexShrink: 0,
      }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
        Focus View: <strong style={{ color: '#fff' }}>{node.label || node.name}</strong>
        <span style={{ opacity: 0.78, fontWeight: 400 }}>(#{node.id} · isolated preview)</span>
      </span>
      <button type="button" className="rgmx-ed-btn" onClick={onExit}>
        ← Back to Page
      </button>
    </div>
  );
}

function ComponentEditBanner({
  component,
  onSave,
  onExit,
}: {
  component: ReusableComponent;
  onSave: () => void;
  onExit: () => void;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '6px 14px',
        background: 'rgba(57, 255, 102, 0.12)',
        borderBottom: '1px solid var(--rgmx-ui-accent-border)',
        color: 'var(--rgmx-ui-accent-text)',
        fontSize: 11.5,
        flexShrink: 0,
      }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
        <IconComponent size={13} />
        Editing Master Component: <strong style={{ color: '#fff' }}>{component.name}</strong>
        <span style={{ opacity: 0.75, fontWeight: 400 }}>(changes update all instances)</span>
      </span>
      <div className="rgmx-ed-row">
        <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={onSave}>
          Save Component
        </button>
        <button type="button" className="rgmx-ed-btn" onClick={onExit}>
          ← Back to Page
        </button>
      </div>
    </div>
  );
}

export function BuilderBanners({
  clientMode,
  focusedOverlayNode,
  editingComponent,
  onExitFocus,
  onSaveComponent,
  onExitComponentEdit,
}: BuilderBannersProps) {
  if (clientMode) return null;

  return (
    <>
      {focusedOverlayNode && !editingComponent && <FocusViewBanner node={focusedOverlayNode} onExit={onExitFocus} />}
      {editingComponent && (
        <ComponentEditBanner component={editingComponent} onSave={onSaveComponent} onExit={onExitComponentEdit} />
      )}
    </>
  );
}
