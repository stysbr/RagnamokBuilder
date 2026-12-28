import type { ReactNode } from 'react';
import type { ActiveScopeKind } from '@shared/styleTarget';

interface PropertyFieldProps {
  label: string;
  modified?: boolean;
  scope?: ActiveScopeKind;
  onReset?: () => void;
  action?: ReactNode;
  children: ReactNode;
}

export function PropertyField({ label, modified = false, scope = 'id', onReset, action, children }: PropertyFieldProps) {
  return (
    <div className="rgmx-ed-prop">
      <div className="rgmx-ed-prop__head">
        <span className="rgmx-ed-prop__label">
          {modified && <span className={`rgmx-ed-mdot rgmx-ed-mdot--${scope}`} title={`Modified on ${scope}`} />}
          {label}
        </span>
        {(action || (modified && onReset)) && (
          <span className="rgmx-ed-prop__actions">
            {action}
            {modified && onReset && (
              <button type="button" className="rgmx-ed-reset-btn" onClick={onReset} title={`Reset ${label}`}>
                ×
              </button>
            )}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
