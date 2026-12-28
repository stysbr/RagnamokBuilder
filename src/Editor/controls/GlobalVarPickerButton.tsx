import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GlobeIcon } from '@radix-ui/react-icons';
import { useEditorStore } from '../store/useEditorStore';
import { SearchInput } from './SearchInput';

export type VarFilterMode =
  | 'all'
  | 'color'
  | 'dimension'
  | 'padding'
  | 'margin'
  | 'gap'
  | 'radius'
  | 'borderWidth'
  | 'width'
  | 'height'
  | 'fontSize'
  | 'lineHeight'
  | 'letterSpacing';

type VarLike = { name: string; value: string; category?: string };

export function isColorVariable(v: VarLike): boolean {
  const cat = (v.category ?? '').toLowerCase();
  const val = v.value.trim();
  return (
    cat === 'color'
    || /^(#|rgb|hsl|oklch|oklab|color-mix|linear-gradient|radial-gradient)/i.test(val)
    || /color|bg|background|surface|accent|primary|secondary|border|muted|ink|ground|text/i.test(v.name)
  );
}

export function isDimensionVariable(v: VarLike): boolean {
  if (isColorVariable(v)) return false;
  const val = v.value.trim();
  if (/font-family|['"]/i.test(val) && !/calc|clamp|var|px|rem|em|%/i.test(val)) return false;
  if (/font-(?:sans|serif|mono|display)|family/i.test(v.name)) return false;
  const cat = (v.category ?? '').toLowerCase();
  return (
    cat === 'layout'
    || cat === 'spacing'
    || cat === 'size'
    || cat === 'radius'
    || /^-?\d*\.?\d+(px|rem|em|%|vw|vh|ch|vmin|vmax)$/i.test(val)
    || /^(clamp|calc|min|max)\s*\(/i.test(val)
    || /space|gap|pad|margin|width|height|size|radius|container|gutter|step/i.test(v.name)
  );
}

function isFontFamilyVariable(v: VarLike): boolean {
  const val = v.value.trim();
  return /font-(?:sans|serif|mono|display)|family/i.test(v.name)
    || (/['"]/.test(val) && !/calc|clamp|var|px|rem|em|%/i.test(val));
}

export function filterVariablesByMode<T extends VarLike>(variables: T[], mode: VarFilterMode): T[] {
  if (mode === 'all') return variables;
  if (mode === 'color') return variables.filter(isColorVariable);
  if (mode === 'dimension') return variables.filter(isDimensionVariable);

  return variables.filter((v) => {
    if (isColorVariable(v) || isFontFamilyVariable(v)) return false;
    const name = v.name.toLowerCase();
    const cat = (v.category ?? '').toLowerCase();
    switch (mode) {
      case 'padding':
        return (cat === 'spacing' && !/margin|gap|radius/.test(name)) || /pad|padding|space|gutter|section-y/.test(name) && !/margin|gap|radius|border|width|height|font|leading|tracking/.test(name);
      case 'margin':
        return (cat === 'spacing' && !/pad|gap|radius/.test(name)) || /margin|space|gutter/.test(name) && !/pad|gap|radius|border|width|height|font|leading|tracking/.test(name);
      case 'gap':
        return (cat === 'spacing' && !/pad|margin|radius/.test(name)) || /gap|space|gutter/.test(name) && !/pad|margin|radius|border|width|height|font|leading|tracking/.test(name);
      case 'radius':
        return cat === 'radius' || /radius|rounded|corner/.test(name);
      case 'borderWidth':
        return /border-(?:w|width)|stroke/.test(name) && !/radius/.test(name);
      case 'width':
        return (/width|container|max-w|min-w|measure/.test(name) || cat === 'width') && !/radius|pad|margin|gap|height|font|border|leading|tracking/.test(name);
      case 'height':
        return (/height|max-h|min-h/.test(name) || cat === 'height') && !/line-height|radius|pad|margin|gap|width|font|border|tracking/.test(name);
      case 'fontSize':
        return /font-size|(^|[-_])fs([-_]|$)|text-|type-|scale/.test(name) && !/radius|pad|margin|gap|width|height|leading|tracking/.test(name);
      case 'lineHeight':
        return /line-height|leading|(^|[-_])lh([-_]|$)/.test(name);
      case 'letterSpacing':
        return /letter-spacing|tracking|(^|[-_])ls([-_]|$)/.test(name);
      default:
        return false;
    }
  });
}

interface GlobalVarPickerButtonProps {
  onSelect: (token: string) => void;
  title?: string;
  filterMode?: VarFilterMode;
}

export function GlobalVarPickerButton({
  onSelect,
  title = 'Insert Global CSS Variable',
  filterMode = 'all',
}: GlobalVarPickerButtonProps) {
  const variables = useEditorStore((s) => s.globalStyles.variables);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 224 });
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);

  const reposition = () => {
    const btn = btnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const popWidth = 232;
    const estimatedHeight = 230;
    const margin = 8;

    let left = rect.right - popWidth;
    if (left < margin) left = margin;
    if (left + popWidth > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - popWidth - margin);
    }

    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const top = spaceBelow >= estimatedHeight || rect.top < estimatedHeight
      ? Math.min(rect.bottom + 4, window.innerHeight - margin - 120)
      : Math.max(margin, rect.top - estimatedHeight - 4);

    setCoords({ top, left, width: popWidth });
  };

  useLayoutEffect(() => {
    if (open) reposition();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onResize = () => setOpen(false);
    const onScroll = (e: Event) => {
      const target = e.target;
      if (target instanceof Node && popRef.current?.contains(target)) {
        return;
      }
      reposition();
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  const baseVars = filterVariablesByMode(variables, filterMode);

  const q = search.trim().toLowerCase();
  const filtered = baseVars.filter(
    (v) => !q || v.name.toLowerCase().includes(q) || v.value.toLowerCase().includes(q) || v.category.toLowerCase().includes(q),
  );

  return (
    <div className="rgmx-var-picker">
      <button
        ref={btnRef}
        type="button"
        className={`rgmx-var-picker__btn ${open ? 'is-open' : ''}`}
        onClick={() => {
          setSearch('');
          setOpen((v) => !v);
        }}
        title={title}
        aria-label={title}
        aria-expanded={open}
      >
        <GlobeIcon width={12} height={12} aria-hidden />
      </button>

      {open && createPortal(
        <div
          ref={popRef}
          className="rgmx-var-picker__pop"
          role="listbox"
          aria-label="Global CSS Variables"
          style={{ position: 'fixed', top: coords.top, left: coords.left, width: coords.width }}
        >
          {baseVars.length > 5 && (
            <SearchInput
              className="rgmx-var-picker__search"
              value={search}
              onValueChange={setSearch}
              placeholder="Filter variables..."
              autoFocus
            />
          )}
          <div className="rgmx-var-picker__list">
            {filtered.length === 0 ? (
              <div className="rgmx-var-picker__empty">No matching global variables.</div>
            ) : (
              filtered.map((v) => {
                const isColor = /^(#|rgb|hsl|oklch)/i.test(v.value.trim());
                return (
                  <button
                    key={v.name}
                    type="button"
                    role="option"
                    className="rgmx-var-picker__item"
                    onClick={() => {
                      onSelect(`var(${v.name})`);
                      setOpen(false);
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
              })
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
