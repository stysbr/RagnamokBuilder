import type { ReactNode } from 'react';
import type { ActiveScopeKind } from '@shared/styleTarget';

interface PropertyFieldProps {
  label: string;
  modified?: boolean;
  scope?: ActiveScopeKind;
  onReset?: () => void;
  children: ReactNode;
}

export function PropertyField({ label, modified = false, scope = 'id', onReset, children }: PropertyFieldProps) {
  return (
    <div className="rgm-ed-prop">
      <div className="rgm-ed-prop__head">
        <span className="rgm-ed-prop__label">
          {modified && <span className={`rgm-ed-mdot rgm-ed-mdot--${scope}`} title={`Modified on ${scope}`} />}
          {label}
        </span>
        {modified && onReset && (
          <button type="button" className="rgm-ed-reset-btn" onClick={onReset} title={`Reset ${label}`}>
            ×
          </button>
        )}
      </div>
      {children}
    </div>
  );
}
