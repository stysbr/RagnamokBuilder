import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface TipState {
  text: string;
  x: number;
  y: number;
}

const SHOW_DELAY_MS = 550;
const TOOL_SELECTOR = 'button[title], button[data-rgmx-tip], [role="tab"][title], [role="tab"][data-rgmx-tip], [role="menuitem"][title], [role="menuitem"][data-rgmx-tip], a[title], a[data-rgmx-tip]';

/**
 * Calm floating tooltip for toolbar/feature buttons and icons inside `.rgmx-ed-shell`.
 * Skips the canvas and non-button elements, and only appears after the cursor pauses.
 */
export function HoverTooltip() {
  const [tip, setTip] = useState<TipState | null>(null);
  const timerRef = useRef<number | null>(null);
  const activeElRef = useRef<HTMLElement | null>(null);
  const tipRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const clearTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const restoreTitle = (el: HTMLElement | null) => {
      if (!el) return;
      const saved = el.getAttribute('data-rgmx-tip');
      if (saved !== null) {
        el.setAttribute('title', saved);
        el.removeAttribute('data-rgmx-tip');
      }
    };

    const hide = () => {
      clearTimer();
      restoreTitle(activeElRef.current);
      activeElRef.current = null;
      setTip(null);
    };

    const scheduleFor = (target: HTMLElement, text: string) => {
      clearTimer();
      timerRef.current = window.setTimeout(() => {
        if (activeElRef.current !== target) return;
        const rect = target.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const top = rect.bottom + 8 + 28 > window.innerHeight - 8
          ? Math.max(8, rect.top - 32)
          : rect.bottom + 8;
        setTip({ text, x: centerX, y: top });
        timerRef.current = null;
      }, SHOW_DELAY_MS);
    };

    const findEligibleTool = (rawTarget: EventTarget | null): HTMLElement | null => {
      const el = (rawTarget as HTMLElement | null)?.closest?.(TOOL_SELECTOR) as HTMLElement | null;
      if (!el || !el.closest('.rgmx-ed-shell')) return null;
      if (el.closest('.rgmx-ed-canvas-wrap, .rgmx-ed-canvas, iframe')) return null;
      return el;
    };

    const onPointerOver = (e: PointerEvent) => {
      const target = findEligibleTool(e.target);
      if (!target) {
        hide();
        return;
      }
      if (activeElRef.current === target) return;

      hide();
      const text = (target.getAttribute('data-rgmx-tip') ?? target.getAttribute('title') ?? '').trim();
      if (!text) return;

      target.setAttribute('data-rgmx-tip', text);
      target.removeAttribute('title');
      activeElRef.current = target;
      scheduleFor(target, text);
    };

    const onPointerMove = () => {
      const target = activeElRef.current;
      if (!target || tipRef.current) return;
      const text = (target.getAttribute('data-rgmx-tip') ?? '').trim();
      if (!text) return;
      // Reset delay while cursor is still moving so tooltip only appears once pointer rests.
      scheduleFor(target, text);
    };

    const onPointerOut = (e: PointerEvent) => {
      if (!activeElRef.current) return;
      const related = e.relatedTarget as Node | null;
      if (related && activeElRef.current.contains(related)) return;
      hide();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hide();
    };

    document.addEventListener('pointerover', onPointerOver, true);
    document.addEventListener('pointermove', onPointerMove, true);
    document.addEventListener('pointerout', onPointerOut, true);
    document.addEventListener('pointerdown', hide, true);
    document.addEventListener('scroll', hide, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      hide();
      document.removeEventListener('pointerover', onPointerOver, true);
      document.removeEventListener('pointermove', onPointerMove, true);
      document.removeEventListener('pointerout', onPointerOut, true);
      document.removeEventListener('pointerdown', hide, true);
      document.removeEventListener('scroll', hide, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, []);

  if (!tip) return null;

  const estW = Math.min(280, tip.text.length * 6.5 + 18);
  const left = Math.min(Math.max(8 + estW / 2, tip.x), window.innerWidth - 8 - estW / 2);

  return createPortal(
    <div
      ref={tipRef}
      className="rgmx-hover-tip"
      role="tooltip"
      style={{ left, top: tip.y, transform: 'translateX(-50%)' }}
    >
      {tip.text}
    </div>,
    document.body,
  );
}
