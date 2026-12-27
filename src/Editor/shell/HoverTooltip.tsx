import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface TipState {
  text: string;
  x: number;
  y: number;
}

/**
 * Lightweight instant floating cursor tooltip for all controls inside `.rgm-ed-shell`.
 * Temporarily moves `title` to `data-rgm-tip` on hover so native slow tooltips never double-fire.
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
      const saved = el.getAttribute('data-rgm-tip');
      if (saved !== null) {
        el.setAttribute('title', saved);
        el.removeAttribute('data-rgm-tip');
      }
    };

    const hide = () => {
      clearTimer();
      restoreTitle(activeElRef.current);
      activeElRef.current = null;
      setTip(null);
    };

    const onPointerOver = (e: PointerEvent) => {
      const target = (e.target as HTMLElement | null)?.closest?.('[title], [data-rgm-tip]') as HTMLElement | null;
      if (!target || !target.closest('.rgm-ed-shell')) {
        hide();
        return;
      }
      if (activeElRef.current === target) return;

      hide();
      const text = (target.getAttribute('data-rgm-tip') ?? target.getAttribute('title') ?? '').trim();
      if (!text) return;

      target.setAttribute('data-rgm-tip', text);
      target.removeAttribute('title');
      activeElRef.current = target;

      const x = e.clientX;
      const y = e.clientY;
      timerRef.current = window.setTimeout(() => {
        setTip({ text, x, y });
      }, 80);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activeElRef.current) return;
      const nextX = e.clientX;
      const nextY = e.clientY;
      setTip((prev) => (prev ? { ...prev, x: nextX, y: nextY } : null));
    };

    const onPointerOut = (e: PointerEvent) => {
      if (!activeElRef.current) return;
      const related = e.relatedTarget as Node | null;
      if (related && activeElRef.current.contains(related)) return;
      hide();
    };

    document.addEventListener('pointerover', onPointerOver, true);
    document.addEventListener('pointermove', onPointerMove, true);
    document.addEventListener('pointerout', onPointerOut, true);
    document.addEventListener('pointerdown', hide, true);
    document.addEventListener('scroll', hide, true);
    return () => {
      hide();
      document.removeEventListener('pointerover', onPointerOver, true);
      document.removeEventListener('pointermove', onPointerMove, true);
      document.removeEventListener('pointerout', onPointerOut, true);
      document.removeEventListener('pointerdown', hide, true);
      document.removeEventListener('scroll', hide, true);
    };
  }, []);

  if (!tip) return null;

  const estW = Math.min(280, tip.text.length * 6.5 + 18);
  const estH = 26;
  const left = tip.x + 12 + estW > window.innerWidth - 8
    ? Math.max(8, tip.x - estW - 10)
    : tip.x + 12;
  const top = tip.y + 18 + estH > window.innerHeight - 8
    ? Math.max(8, tip.y - estH - 10)
    : tip.y + 18;

  return createPortal(
    <div
      ref={tipRef}
      className="rgm-hover-tip"
      role="tooltip"
      style={{ left, top }}
    >
      {tip.text}
    </div>,
    document.body,
  );
}
