import type { ReactNode } from 'react';

export interface IconButtonOption {
  value: string;
  title: string;
  icon: ReactNode;
}

interface IconButtonGroupProps {
  value: string;
  options: IconButtonOption[];
  onChange: (value: string) => void;
}

export function IconButtonGroup({ value, options, onChange }: IconButtonGroupProps) {
  return (
    <div className="rgmx-ed-icon-group">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            className={`rgmx-ed-icon-btn ${active ? 'is-active' : ''}`}
            title={opt.title}
            onClick={() => onChange(active ? '' : opt.value)}
          >
            {opt.icon}
          </button>
        );
      })}
    </div>
  );
}
