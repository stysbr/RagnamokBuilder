import { useEffect, useState } from 'react';
import { CopyIcon, PlayIcon, ResetIcon } from '@radix-ui/react-icons';
import type { GsapTweenConfig } from '@shared/motion';

export interface MotionMenuState {
  tweenId: string;
  x: number;
  y: number;
}

interface MotionContextMenuProps {
  menu: MotionMenuState | null;
  tween: GsapTweenConfig | null;
  index: number;
  total: number;
  canFocusElement: boolean;
  canRevert: boolean;
  hasClipboard: boolean;
  onClose: () => void;
  onPreview: () => void;
  onFocusElement: () => void;
  onDuplicate: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onCopySettings: () => void;
  onPasteSettings: () => void;
  onResetDelay: () => void;
  onRevertStep: () => void;
  onResetStep: () => void;
  onDelete: () => void;
}

export function MotionContextMenu({
  menu,
  tween,
  index,
  total,
  canFocusElement,
  canRevert,
  hasClipboard,
  onClose,
  onPreview,
  onFocusElement,
  onDuplicate,
  onMoveUp,
  onMoveDown,
  onCopySettings,
  onPasteSettings,
  onResetDelay,
  onRevertStep,
  onResetStep,
  onDelete,
}: MotionContextMenuProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const close = () => onClose();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', close, true);
    };
  }, [onClose]);

  if (!mounted || !menu || !tween) return null;

  const act = (fn: () => void) => {
    fn();
    onClose();
  };

  const top = Math.max(8, Math.min(menu.y, window.innerHeight - 310));
  const left = Math.max(8, Math.min(menu.x, window.innerWidth - 236));
  const targetLabel = tween.selector?.trim() || `#${tween.targetId}`;

  return (
    <div
      className="rgmx-ctx-menu"
      style={{ top, left }}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="rgmx-ctx-menu__head">
        <span>{targetLabel}</span>
        <code>{tween.method} · {tween.duration}s</code>
      </div>

      <button type="button" onClick={() => act(onPreview)}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><PlayIcon width={11} height={11} aria-hidden /> Preview Step</span><small>live</small>
      </button>
      <button type="button" disabled={!canFocusElement} onClick={() => act(onFocusElement)}>
        <span>Select Element on Canvas</span><small>#{tween.targetId}</small>
      </button>

      <div className="rgmx-ctx-menu__sep" />
      <button type="button" onClick={() => act(onDuplicate)}>
        <span>Duplicate Step</span><small><CopyIcon width={11} height={11} aria-hidden /></small>
      </button>
      <button type="button" disabled={index <= 0} onClick={() => act(onMoveUp)}>
        <span>Move Up</span><small>↑</small>
      </button>
      <button type="button" disabled={index >= total - 1} onClick={() => act(onMoveDown)}>
        <span>Move Down</span><small>↓</small>
      </button>

      <div className="rgmx-ctx-menu__sep" />
      <button type="button" onClick={() => act(onCopySettings)}>
        <span>Copy Step Settings</span><small>ease/vars</small>
      </button>
      <button type="button" disabled={!hasClipboard} onClick={() => act(onPasteSettings)}>
        <span>Paste Step Settings</span>
      </button>
      <button type="button" disabled={tween.delay === 0 && !tween.position} onClick={() => act(onResetDelay)}>
        <span>Reset Timing (0s delay)</span>
      </button>
      <button type="button" disabled={!canRevert} onClick={() => act(onRevertStep)}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><ResetIcon width={11} height={11} aria-hidden /> Revert to Previous</span><small>undo</small>
      </button>
      <button type="button" onClick={() => act(onResetStep)}>
        <span>Reset to Factory Default</span><small>default</small>
      </button>

      <div className="rgmx-ctx-menu__sep" />
      <button type="button" className="is-danger" onClick={() => act(onDelete)}>
        <span>× Delete Step</span><small>del</small>
      </button>
    </div>
  );
}
