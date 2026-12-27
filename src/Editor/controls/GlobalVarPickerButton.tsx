import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GlobeIcon } from '@radix-ui/react-icons';
import { useEditorStore } from '../store/useEditorStore';
import { SearchInput } from './SearchInput';

interface GlobalVarPickerButtonProps {
  onSelect: (token: string) => void;
  title?: string;
  filterMode?: 'all' | 'color';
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

  const baseVars = filterMode === 'color'
    ? variables.filter((v) =>
        v.category === 'color'
        || /^(#|rgb|hsl|oklch)/i.test(v.value.trim())
        || /color|bg|surface|accent|primary|secondary|text|border|muted/i.test(v.name),
      )
    : variables;

  const q = search.trim().toLowerCase();
  const filtered = baseVars.filter(
    (v) => !q || v.name.toLowerCase().includes(q) || v.value.toLowerCase().includes(q) || v.category.toLowerCase().includes(q),
  );

  return (
    <div className="rgm-var-picker">
      <button
        ref={btnRef}
        type="button"
        className={`rgm-var-picker__btn ${open ? 'is-open' : ''}`}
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
          className="rgm-var-picker__pop"
          role="listbox"
          aria-label="Global CSS Variables"
          style={{ position: 'fixed', top: coords.top, left: coords.left, width: coords.width }}
        >
          {baseVars.length > 5 && (
            <SearchInput
              className="rgm-var-picker__search"
              value={search}
              onValueChange={setSearch}
              placeholder="Filter variables..."
              autoFocus
            />
          )}
          <div className="rgm-var-picker__list">
            {filtered.length === 0 ? (
              <div className="rgm-var-picker__empty">No matching global variables.</div>
            ) : (
              filtered.map((v) => {
                const isColor = /^(#|rgb|hsl|oklch)/i.test(v.value.trim());
                return (
                  <button
                    key={v.name}
                    type="button"
                    role="option"
                    className="rgm-var-picker__item"
                    onClick={() => {
                      onSelect(`var(${v.name})`);
                      setOpen(false);
                    }}
                  >
                    <span className="rgm-var-picker__item-left">
                      {isColor && (
                        <span className="rgm-var-picker__swatch" style={{ background: v.value }} aria-hidden="true" />
                      )}
                      <span className="rgm-var-picker__name">{v.name}</span>
                    </span>
                    <span className="rgm-var-picker__val">{v.value}</span>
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
