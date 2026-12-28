import { useState, type ReactNode } from 'react';
import { ChevronDownIcon, ChevronRightIcon, ResetIcon } from '@radix-ui/react-icons';
import type { ActiveScopeKind } from '@shared/styleTarget';

interface AccordionGroupProps {
  title: string;
  defaultOpen?: boolean;
  forceOpen?: boolean;
  hasActive?: boolean;
  scope?: ActiveScopeKind;
  onResetGroup?: () => void;
  children: ReactNode;
}

export function AccordionGroup({
  title,
  defaultOpen = false,
  forceOpen = false,
  hasActive = false,
  scope = 'id',
  onResetGroup,
  children,
}: AccordionGroupProps) {
  const [open, setOpen] = useState(defaultOpen);
  const isOpen = forceOpen || open;

  const toggle = () => {
    if (!forceOpen) setOpen((o) => !o);
  };

  return (
    <div className="rgmx-ed-acc">
      <div
        className="rgmx-ed-acc__head"
        onClick={toggle}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', userSelect: 'none' }}
      >
        <button
          type="button"
          className="rgmx-ed-acc__title"
          aria-expanded={isOpen}
          onClick={(e) => {
            e.stopPropagation();
            toggle();
          }}
          style={{ background: 'none', border: 0, color: 'inherit', font: 'inherit', flex: 1, textAlign: 'left', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
        >
          {hasActive && <span className={`rgmx-ed-mdot rgmx-ed-mdot--${scope}`} />}
          {title}
        </button>
        <span className="rgmx-ed-acc__right" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {hasActive && onResetGroup && (
            <button
              type="button"
              className="rgmx-ed-reset-btn"
              onClick={(e) => {
                e.stopPropagation();
                onResetGroup();
              }}
              title={`Reset all ${title}`}
            >
              <ResetIcon width={11} height={11} aria-hidden />
            </button>
          )}
          <span className="rgmx-ed-acc__chev" aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', paddingLeft: 4 }}>
            {isOpen ? <ChevronDownIcon width={12} height={12} aria-hidden /> : <ChevronRightIcon width={12} height={12} aria-hidden />}
          </span>
        </span>
      </div>
      {isOpen && <div className="rgmx-ed-acc__body">{children}</div>}
    </div>
  );
}
