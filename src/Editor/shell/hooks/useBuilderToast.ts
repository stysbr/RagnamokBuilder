import { useCallback, useEffect, useRef, useState } from 'react';

export interface BuilderToast {
  kind: 'ok' | 'error';
  text: string;
}

export function useBuilderToast() {
  const [toast, setToast] = useState<BuilderToast | null>(null);
  const timerRef = useRef<number | null>(null);

  const showToast = useCallback((kind: 'ok' | 'error', text: string) => {
    setToast({ kind, text });
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    // eslint-disable-next-line no-restricted-syntax -- auto-dismiss timer cleared on re-trigger and unmount
    timerRef.current = window.setTimeout(
      () => {
        setToast(null);
        timerRef.current = null;
      },
      kind === 'error' ? 3600 : 1900,
    );
  }, []);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  return { toast, showToast };
}
