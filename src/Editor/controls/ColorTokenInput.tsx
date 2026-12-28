import { useId } from 'react';
import { useEditorStore } from '../store/useEditorStore';
import { GlobalVarPickerButton } from './GlobalVarPickerButton';

interface ColorTokenInputProps {
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}

export function ColorTokenInput({ value, placeholder = 'var(--rgmx-text)', onChange }: ColorTokenInputProps) {
  const listId = useId();
  const variables = useEditorStore((s) => s.globalStyles.variables);
  const colorPickerValue = value.startsWith('#') && value.length === 7 ? value : '#3b82f6';
  const colorVars = variables.filter((v) =>
    v.category === 'color' ||
    /^(#|rgb|hsl|oklch)/i.test(v.value.trim()) ||
    /color|bg|surface|accent|primary|secondary|text|border|muted/i.test(v.name),
  );

  return (
    <div className="rgmx-ed-color-input">
      <input
        type="color"
        value={colorPickerValue}
        onChange={(e) => onChange(e.target.value)}
        className="rgmx-ed-color-swatch"
        title="Pick color"
      />
      <div className="rgmx-unit-input rgmx-unit-input--color">
        <input
          className="rgmx-unit-input__field"
          value={value}
          placeholder={placeholder}
          list={listId}
          onChange={(e) => onChange(e.target.value)}
        />
        <GlobalVarPickerButton filterMode="color" onSelect={(token) => onChange(token)} title="Pick Global Color Variable" />
      </div>
      <datalist id={listId}>
        {colorVars.map((v) => (
          <option key={v.name} value={`var(${v.name})`}>{v.value}</option>
        ))}
      </datalist>
    </div>
  );
}
