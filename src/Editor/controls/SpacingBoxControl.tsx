import { useState } from 'react';
import { Link2Icon } from '@radix-ui/react-icons';
import type { ActiveScopeKind } from '@shared/styleTarget';
import { hasValue } from '@shared/styleTarget';
import { CSS_VARS_DATALIST_ID } from './CssVarDatalist';
import { GlobalVarPickerButton } from './GlobalVarPickerButton';
import { parseUnitValue } from './UnitValueInput';
import { PropertyField } from './PropertyField';

export interface SpacingBoxValue {
  top?: string;
  right?: string;
  bottom?: string;
  left?: string;
}

interface SpacingBoxControlProps {
  label: string;
  value: SpacingBoxValue | undefined;
  scope: ActiveScopeKind;
  sideLabels?: [string, string, string, string];
  onChange: (next: SpacingBoxValue) => void;
  onReset: () => void;
}

const SIDE_KEYS: Array<keyof SpacingBoxValue> = ['top', 'right', 'bottom', 'left'];
const DEFAULT_SIDE_LABELS: [string, string, string, string] = ['Top', 'Right', 'Bottom', 'Left'];
const QUICK_UNITS = ['px', 'rem', 'em', '%'] as const;
type QuickUnit = (typeof QUICK_UNITS)[number];

function detectActiveUnit(current: SpacingBoxValue): QuickUnit | null {
  for (const key of SIDE_KEYS) {
    const raw = current[key];
    if (!raw || !raw.trim()) continue;
    const parsed = parseUnitValue(raw);
    if (!parsed.isRawExpr && (QUICK_UNITS as readonly string[]).includes(parsed.unit)) {
      return parsed.unit as QuickUnit;
    }
  }
  return null;
}

export function SpacingBoxControl({
  label,
  value,
  scope,
  sideLabels = DEFAULT_SIDE_LABELS,
  onChange,
  onReset,
}: SpacingBoxControlProps) {
  const [linked, setLinked] = useState(false);
  const [preferredUnit, setPreferredUnit] = useState<QuickUnit>('px');
  const current = value ?? {};
  const activeUnit = detectActiveUnit(current) ?? preferredUnit;

  const updateSide = (side: keyof SpacingBoxValue, raw: string) => {
    if (linked) {
      onChange({ top: raw, right: raw, bottom: raw, left: raw });
    } else {
      onChange({ ...current, [side]: raw });
    }
  };

  const applyUnitToAll = (unit: QuickUnit) => {
    setPreferredUnit(unit);
    const next: SpacingBoxValue = { ...current };
    let changed = false;
    for (const key of SIDE_KEYS) {
      const val = current[key] ?? '';
      if (!val.trim()) continue;
      const parsed = parseUnitValue(val);
      if (!parsed.isRawExpr && parsed.num !== '' && parsed.num !== 'auto') {
        next[key] = `${parsed.num}${unit}`;
        changed = true;
      }
    }
    if (changed) onChange(next);
  };

  const applyGlobalVar = (token: string) => {
    onChange({ top: token, right: token, bottom: token, left: token });
  };

  return (
    <PropertyField label={label} modified={hasValue(current)} scope={scope} onReset={onReset}>
      <div className="rgm-spacing-box">
        <div className="rgm-spacing-grid-2x2">
          {SIDE_KEYS.map((key, idx) => {
            const sideLabel = sideLabels[idx] ?? DEFAULT_SIDE_LABELS[idx]!;
            return (
              <label key={key} className="rgm-spacing-cell" title={`${label} — ${sideLabel}`}>
                <span>{sideLabel}</span>
                <input
                  list={CSS_VARS_DATALIST_ID}
                  value={current[key] ?? ''}
                  placeholder={`0${activeUnit}`}
                  onChange={(e) => updateSide(key, e.target.value)}
                />
              </label>
            );
          })}
        </div>
        <div className="rgm-spacing-tools">
          <div className="rgm-spacing-units" role="group" aria-label="Unit selector">
            {QUICK_UNITS.map((u) => {
              const isSelected = activeUnit === u;
              return (
                <button
                  key={u}
                  type="button"
                  aria-pressed={isSelected}
                  className={`rgm-spacing-unit-btn ${isSelected ? 'is-active' : ''}`}
                  onClick={() => applyUnitToAll(u)}
                  title={`Use ${u} unit`}
                >
                  {u}
                </button>
              );
            })}
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <button
              type="button"
              className={`rgm-ed-icon-btn rgm-spacing-link ${linked ? 'is-active' : ''}`}
              onClick={() => setLinked((l) => !l)}
              title="Link all 4 sides"
              aria-label="Link all 4 sides"
              aria-pressed={linked}
            >
              <Link2Icon width={13} height={13} aria-hidden />
            </button>
            <GlobalVarPickerButton onSelect={applyGlobalVar} title="Apply Global Variable to all 4 sides" />
          </div>
        </div>
      </div>
    </PropertyField>
  );
}
