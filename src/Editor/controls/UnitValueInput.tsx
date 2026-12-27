import { GlobalVarPickerButton } from './GlobalVarPickerButton';

export const CSS_UNITS = ['px', 'rem', 'em', '%', 'vw', 'vh', 'ch', 'auto'] as const;

interface UnitValueInputProps {
  value: string;
  placeholder?: string;
  defaultUnit?: string;
  allowUnitless?: boolean;
  onChange: (next: string) => void;
}

const VALUE_UNIT_RE = /^(-?\d*\.?\d+)\s*(px|rem|em|%|vw|vh|ch)?$/i;

export function parseUnitValue(raw: string): { num: string; unit: string; isRawExpr: boolean } {
  const trimmed = raw.trim();
  if (trimmed === '') return { num: '', unit: '', isRawExpr: false };
  if (trimmed === 'auto') return { num: 'auto', unit: 'auto', isRawExpr: false };
  const match = VALUE_UNIT_RE.exec(trimmed);
  if (match) {
    return { num: match[1] ?? '', unit: (match[2] ?? '').toLowerCase(), isRawExpr: false };
  }
  return { num: trimmed, unit: '', isRawExpr: true };
}

export function UnitValueInput({
  value,
  placeholder = '0',
  defaultUnit = 'px',
  allowUnitless = false,
  onChange,
}: UnitValueInputProps) {
  const parsed = parseUnitValue(value);
  const selectedUnit = parsed.isRawExpr ? '' : (parsed.unit || (allowUnitless && parsed.num !== '' ? '' : ''));

  const handleUnitChange = (nextUnit: string) => {
    if (nextUnit === 'auto') {
      onChange('auto');
      return;
    }
    if (nextUnit === '') {
      if (parsed.num !== '' && parsed.num !== 'auto' && !parsed.isRawExpr) {
        onChange(parsed.num);
      }
      return;
    }
    const baseNum = parsed.num && parsed.num !== 'auto' && !parsed.isRawExpr ? parsed.num : '';
    onChange(baseNum ? `${baseNum}${nextUnit}` : `0${nextUnit}`);
  };

  const handleInputChange = (raw: string) => {
    if (raw.trim() === '') {
      onChange('');
      return;
    }
    if (/^-?\d*\.?\d+$/.test(raw.trim()) && !allowUnitless && defaultUnit !== '') {
      onChange(raw);
      return;
    }
    onChange(raw);
  };

  return (
    <div className="rgm-unit-input">
      <input
        className="rgm-unit-input__field"
        value={value}
        placeholder={placeholder}
        onChange={(e) => handleInputChange(e.target.value)}
      />
      <select
        className={`rgm-unit-input__unit ${selectedUnit ? 'is-selected' : ''}`}
        aria-label="Unit"
        value={selectedUnit}
        onChange={(e) => handleUnitChange(e.target.value)}
        title="Choose CSS unit"
      >
        <option value="">{allowUnitless ? '—' : '-'}</option>
        {CSS_UNITS.map((u) => (
          <option key={u} value={u}>{u}</option>
        ))}
      </select>
      <GlobalVarPickerButton onSelect={(token) => onChange(token)} />
    </div>
  );
}
