import { useState } from 'react';
import { MoonIcon, SunIcon } from '@radix-ui/react-icons';
import { getLightModePrankMessage } from '@shared/personality/roasts';

interface LightModePrankButtonProps {
  onNotify?: (kind: 'ok' | 'error', text: string) => void;
}

export function LightModePrankButton({ onNotify }: LightModePrankButtonProps) {
  const [clicks, setClicks] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [label, setLabel] = useState('Light Mode');

  const triggerPrank = () => {
    const next = clicks + 1;
    setClicks(next);
    const result = getLightModePrankMessage(next);
    setLabel(result.label);

    setShaking(false);
    window.requestAnimationFrame(() => setShaking(true));
    window.setTimeout(() => setShaking(false), 300);

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (result.flash && !reducedMotion) {
      onNotify?.('ok', result.message);
      const flash = document.createElement('div');
      flash.className = 'rgmx-prank-flash';
      flash.setAttribute('aria-hidden', 'true');
      document.body.appendChild(flash);
      window.setTimeout(() => {
        flash.remove();
        onNotify?.('ok', 'Nope. Back to dark.');
      }, 180);
      return;
    }

    onNotify?.('ok', result.message);
  };

  return (
    <button
      type="button"
      className={`rgmx-ed-icon-tool ${shaking ? 'rgmx-prank-shake' : ''}`}
      onClick={triggerPrank}
      title={label}
      aria-label={label}
    >
      {clicks >= 3 ? <MoonIcon width={14} height={14} aria-hidden /> : <SunIcon width={14} height={14} aria-hidden />}
    </button>
  );
}
