import { getCopy } from '@shared/personality/copy';

interface ExitConfirmModalProps {
  open: boolean;
  clientMode: boolean;
  onCancel: () => void;
  onDiscard: () => void;
  onSaveAndLeave: () => void;
}

export function ExitConfirmModal({
  open,
  clientMode,
  onCancel,
  onDiscard,
  onSaveAndLeave,
}: ExitConfirmModalProps) {
  if (!open) return null;

  return (
    <div className="rgmx-client-popover-backdrop" onClick={onCancel} role="presentation">
      <div
        className="rgmx-client-popover"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="rgmx-exit-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rgmx-client-popover__head">
          <strong id="rgmx-exit-title">{getCopy('unsavedTitle', clientMode)}</strong>
          <button type="button" className="rgmx-client-close" onClick={onCancel} aria-label="Close">
            ×
          </button>
        </div>
        <div className="rgmx-client-popover__body">
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: 'var(--rgmx-ui-muted, #cbd5e1)' }}>
            {getCopy('unsavedBody', clientMode)}
          </p>
        </div>
        <div className="rgmx-client-popover__foot" style={{ gap: 8 }}>
          <button type="button" className="rgmx-ed-btn" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="rgmx-ed-btn rgmx-ed-btn--danger" onClick={onDiscard}>
            Discard &amp; Leave
          </button>
          <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={onSaveAndLeave}>
            Save &amp; Leave
          </button>
        </div>
      </div>
    </div>
  );
}
