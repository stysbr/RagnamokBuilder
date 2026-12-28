import type { InputHTMLAttributes, Ref } from 'react';
import { Cross2Icon } from '@radix-ui/react-icons';

interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> {
  value: string;
  onValueChange: (next: string) => void;
  wrapperClassName?: string;
  clearLabel?: string;
  inputRef?: Ref<HTMLInputElement>;
}

export function SearchInput({
  value,
  onValueChange,
  wrapperClassName = '',
  className = '',
  clearLabel = 'Clear search',
  style,
  inputRef,
  ...rest
}: SearchInputProps) {
  return (
    <div className={`rgmx-search-wrap ${wrapperClassName}`.trim()} style={style}>
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        className={`rgmx-search-input ${className}`.trim()}
        {...rest}
      />
      {value !== '' && (
        <button
          type="button"
          className="rgmx-search-clear"
          onClick={() => onValueChange('')}
          aria-label={clearLabel}
          title={clearLabel}
        >
          <Cross2Icon width={11} height={11} aria-hidden />
        </button>
      )}
    </div>
  );
}
