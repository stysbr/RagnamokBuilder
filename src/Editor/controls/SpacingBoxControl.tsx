import { useState } from 'react';
import { Link2Icon, LinkBreak2Icon } from '@radix-ui/react-icons';
import type { ActiveScopeKind } from '@shared/styleTarget';
import { hasValue } from '@shared/styleTarget';
import { UnitValueInput } from './UnitValueInput';
import type { VarFilterMode } from './GlobalVarPickerButton';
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
  varFilter?: VarFilterMode;
  onChange: (next: SpacingBoxValue) => void;
  onReset: () => void;
}

const SIDE_KEYS: Array<keyof SpacingBoxValue> = ['top', 'right', 'bottom', 'left'];
const DEFAULT_SIDE_LABELS: [string, string, string, string] = ['Top', 'Right', 'Bottom', 'Left'];

function areSidesEqual(current: SpacingBoxValue): boolean {
  const values = SIDE_KEYS.map((k) => (current[k] ?? '').trim());
  const nonEmpty = values.filter(Boolean);
  if (nonEmpty.length === 0) return true;
  return values.every((v) => v === values[0]);
}

function firstValue(current: SpacingBoxValue): string {
  for (const key of SIDE_KEYS) {
    const val = (current[key] ?? '').trim();
    if (val) return val;
  }
  return '';
}

export function SpacingBoxControl({
  label,
  value,
  scope,
  sideLabels = DEFAULT_SIDE_LABELS,
  varFilter = 'dimension',
  onChange,
  onReset,
}: SpacingBoxControlProps) {
  const current = value ?? {};
  const [linked, setLinked] = useState<boolean>(() => areSidesEqual(current));

  const updateAll = (nextVal: string) => {
    onChange({ top: nextVal, right: nextVal, bottom: nextVal, left: nextVal });
  };

  const updateSide = (side: keyof SpacingBoxValue, nextVal: string) => {
    onChange({ ...current, [side]: nextVal });
  };

  const toggleLinked = () => {
    if (!linked) {
      const seed = firstValue(current);
      if (seed) {
        updateAll(seed);
      }
      setLinked(true);
    } else {
      setLinked(false);
    }
  };

  const linkButton = (
    <button
      type="button"
      className={`rgmx-spacing-link-btn ${linked ? 'is-active' : ''}`}
      onClick={toggleLinked}
      title={linked ? 'Unlink sides (edit individually)' : 'Link all 4 sides'}
      aria-label={linked ? `Unlink ${label} sides` : `Link all ${label} sides`}
      aria-pressed={linked}
    >
      {linked ? <Link2Icon width={12} height={12} aria-hidden /> : <LinkBreak2Icon width={12} height={12} aria-hidden />}
    </button>
  );

  return (
    <PropertyField label={label} modified={hasValue(current)} scope={scope} onReset={onReset} action={linkButton}>
      {linked ? (
        <UnitValueInput
          value={firstValue(current)}
          placeholder="0"
          varFilter={varFilter}
          onChange={updateAll}
        />
      ) : (
        <div className="rgmx-spacing-sides">
          {SIDE_KEYS.map((key, idx) => {
            const sideLabel = sideLabels[idx] ?? DEFAULT_SIDE_LABELS[idx]!;
            return (
              <div key={key} className="rgmx-spacing-side-row">
                <span className="rgmx-spacing-side-label" title={`${label} — ${sideLabel}`}>
                  {sideLabel}
                </span>
                <UnitValueInput
                  value={current[key] ?? ''}
                  placeholder="0"
                  varFilter={varFilter}
                  onChange={(nextVal) => updateSide(key, nextVal)}
                />
              </div>
            );
          })}
        </div>
      )}
    </PropertyField>
  );
}
