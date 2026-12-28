import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDownIcon, ChevronUpIcon } from '@radix-ui/react-icons';
import { useEditorStore } from '../store/useEditorStore';
import { GlobalVarPickerButton, filterVariablesByMode, type VarFilterMode } from './GlobalVarPickerButton';

export const CSS_UNITS = ['px', 'rem', 'em', '%', 'vw', 'vh', 'ch', 'auto'] as const;

interface UnitValueInputProps {
  value: string;
  placeholder?: string;
  defaultUnit?: string;
  allowUnitless?: boolean;
  varFilter?: VarFilterMode;
  onChange: (next: string) => void;
}

const VALUE_UNIT_RE = /^(-?\d*\.?\d+)\s*(px|rem|em|%|vw|vh|ch)?$/i;
const RAW_FN_RE = /^(clamp|calc|min|max|minmax|fit-content)\s*\(/i;
const VAR_QUERY_RE = /^var\s*\(\s*([^)]*)$/i;

export function parseUnitValue(raw: string): { num: string; unit: string; isRawExpr: boolean } {
  const trimmed = raw.trim();
  if (trimmed === '') return { num: '', unit: '', isRawExpr: false };
  if (trimmed.toLowerCase() === 'auto') return { num: 'auto', unit: 'auto', isRawExpr: false };
  const match = VALUE_UNIT_RE.exec(trimmed);
  if (match) {
    return { num: match[1] ?? '', unit: (match[2] ?? '').toLowerCase(), isRawExpr: false };
  }
  return { num: trimmed, unit: '', isRawExpr: true };
}

function getVarSearchTerm(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toLowerCase() === 'auto' || RAW_FN_RE.test(trimmed)) return null;
  if (VALUE_UNIT_RE.test(trimmed)) return null;
  const varMatch = VAR_QUERY_RE.exec(trimmed);
  if (varMatch) return (varMatch[1] ?? '').trim().toLowerCase();
  if (trimmed.startsWith('--')) return trimmed.toLowerCase();
  if (/^[a-z][a-z0-9_-]*$/i.test(trimmed) && !trimmed.includes(')')) {
    return trimmed.toLowerCase();
  }
  return null;
}

function stepForUnit(unit: string, allowUnitless: boolean): number {
  if (unit === 'rem' || unit === 'em' || (allowUnitless && unit === '')) return 0.1;
  return 1;
}

function formatStepped(num: number): string {
  const rounded = Number(num.toFixed(4));
  return String(rounded === 0 ? 0 : rounded);
}

export function UnitValueInput({
  value,
  placeholder = '0',
  defaultUnit = 'px',
  allowUnitless = false,
  varFilter = 'dimension',
  onChange,
}: UnitValueInputProps) {
  const variables = useEditorStore((s) => s.globalStyles.variables);
  const [focused, setFocused] = useState(false);
  const [suggestDismissed, setSuggestDismissed] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 220 });
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);

  const parsed = parseUnitValue(value);
  const selectedUnit = parsed.isRawExpr ? '' : parsed.unit;
  const canStep = !parsed.isRawExpr && parsed.unit !== 'auto';

  const varQuery = focused && !suggestDismissed ? getVarSearchTerm(value) : null;
  const matchedVars = useMemo(() => {
    if (varQuery === null) return [];
    const normalized = varQuery.replace(/^--+/, '');
    // Only show suggestions once the user actually types a variable query.
    if (normalized === '') return [];
    const pool = filterVariablesByMode(variables, varFilter);
    return pool
      .filter((v) => v.name.toLowerCase().includes(normalized) || v.value.toLowerCase().includes(normalized))
      .slice(0, 12);
  }, [varQuery, varFilter, variables]);

  const showSuggest = varQuery !== null && matchedVars.length > 0;

  useLayoutEffect(() => {
    if (!showSuggest || !wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const width = Math.max(210, rect.width);
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    const estH = Math.min(200, matchedVars.length * 28 + 12);
    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const top = spaceBelow >= estH || rect.top < estH
      ? Math.min(rect.bottom + 3, window.innerHeight - 60)
      : Math.max(8, rect.top - estH - 3);
    setCoords({ top, left, width });
  }, [showSuggest, matchedVars.length, value]);

  useEffect(() => {
    setActiveIdx(0);
  }, [varQuery]);

  useEffect(() => {
    if (!showSuggest) return;
    const onScroll = () => setSuggestDismissed(true);
    window.addEventListener('scroll', onScroll, true);
    return () => window.removeEventListener('scroll', onScroll, true);
  }, [showSuggest]);

  const handleStep = (direction: 1 | -1, large = false) => {
    if (!canStep) return;
    const unit = parsed.unit || (allowUnitless ? '' : defaultUnit);
    const base = parsed.num === '' ? 0 : Number(parsed.num);
    if (!Number.isFinite(base)) return;
    const delta = stepForUnit(unit, allowUnitless) * (large ? 10 : 1) * direction;
    const nextNum = formatStepped(base + delta);
    onChange(unit ? `${nextNum}${unit}` : nextNum);
  };

  const handleUnitChange = (nextUnit: string) => {
    setSuggestDismissed(true);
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
    setSuggestDismissed(false);
    if (raw.trim() === '') {
      onChange('');
      return;
    }
    if (raw.trim().toLowerCase() === 'auto') {
      onChange('auto');
      return;
    }
    onChange(raw);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (showSuggest) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % matchedVars.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + matchedVars.length) % matchedVars.length);
        return;
      }
      if (e.key === 'Enter') {
        const picked = matchedVars[activeIdx];
        if (picked) {
          e.preventDefault();
          onChange(`var(${picked.name})`);
          setSuggestDismissed(true);
          return;
        }
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setSuggestDismissed(true);
        return;
      }
    }

    if (canStep && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      handleStep(e.key === 'ArrowUp' ? 1 : -1, e.shiftKey);
    }
  };

  return (
    <div ref={wrapRef} className="rgmx-unit-input">
      <input
        className="rgmx-unit-input__field"
        value={value}
        placeholder={placeholder}
        onFocus={() => {
          setFocused(true);
          setSuggestDismissed(false);
        }}
        onBlur={(e) => {
          if (popRef.current?.contains(e.relatedTarget as Node | null)) return;
          setFocused(false);
        }}
        onChange={(e) => handleInputChange(e.target.value)}
        onKeyDown={handleKeyDown}
        aria-autocomplete="list"
        aria-expanded={showSuggest}
      />
      <div className="rgmx-unit-stepper" aria-hidden="false">
        <button
          type="button"
          className="rgmx-unit-stepper__btn"
          disabled={!canStep}
          onClick={(e) => handleStep(1, e.shiftKey)}
          title="Increase (Shift for ×10)"
          aria-label="Increase value"
        >
          <ChevronUpIcon width={10} height={10} aria-hidden />
        </button>
        <button
          type="button"
          className="rgmx-unit-stepper__btn"
          disabled={!canStep}
          onClick={(e) => handleStep(-1, e.shiftKey)}
          title="Decrease (Shift for ×10)"
          aria-label="Decrease value"
        >
          <ChevronDownIcon width={10} height={10} aria-hidden />
        </button>
      </div>
      <select
        className={`rgmx-unit-input__unit ${selectedUnit ? 'is-selected' : ''}`}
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
      <GlobalVarPickerButton filterMode={varFilter} onSelect={(token) => onChange(token)} />

      {showSuggest && createPortal(
        <div
          ref={popRef}
          className="rgmx-var-picker__pop rgmx-unit-suggest"
          role="listbox"
          aria-label="Matching CSS Variables"
          style={{ position: 'fixed', top: coords.top, left: coords.left, width: coords.width }}
        >
          <div className="rgmx-var-picker__list">
            {matchedVars.map((v, idx) => {
              const isColor = /^(#|rgb|hsl|oklch)/i.test(v.value.trim());
              return (
                <button
                  key={v.name}
                  type="button"
                  role="option"
                  aria-selected={idx === activeIdx}
                  className={`rgmx-var-picker__item ${idx === activeIdx ? 'is-active' : ''}`}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onChange(`var(${v.name})`);
                    setSuggestDismissed(true);
                  }}
                >
                  <span className="rgmx-var-picker__item-left">
                    {isColor && (
                      <span className="rgmx-var-picker__swatch" style={{ background: v.value }} aria-hidden="true" />
                    )}
                    <span className="rgmx-var-picker__name">{v.name}</span>
                  </span>
                  <span className="rgmx-var-picker__val">{v.value}</span>
                </button>
              );
            })}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
