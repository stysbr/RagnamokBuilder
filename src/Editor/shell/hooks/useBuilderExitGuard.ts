import { useCallback, useEffect, useRef, useState } from 'react';
import { useEditorStore } from '../../store/useEditorStore';

interface UseBuilderExitGuardArgs {
  adminUrl: string;
  onSave: () => Promise<void>;
}

interface ExitRefs {
  allowExitRef: React.MutableRefObject<boolean>;
  guardPushedRef: React.MutableRefObject<boolean>;
  exitTargetRef: React.MutableRefObject<'admin' | 'back'>;
}

function useExitListeners(dirty: boolean, refs: ExitRefs, onOpenConfirm: () => void): void {
  const { allowExitRef, guardPushedRef, exitTargetRef } = refs;
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!useEditorStore.getState().dirty || allowExitRef.current) return;
      e.preventDefault();
      e.returnValue = '';
      return '';
    };
    const onPopState = () => {
      if (allowExitRef.current || !useEditorStore.getState().dirty) return;
      window.history.pushState({ rgmxGuard: true }, '', window.location.href);
      guardPushedRef.current = true;
      exitTargetRef.current = 'back';
      onOpenConfirm();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('popstate', onPopState);
    };
  }, [allowExitRef, exitTargetRef, guardPushedRef, onOpenConfirm]);

  useEffect(() => {
    if (dirty && !guardPushedRef.current && !allowExitRef.current) {
      window.history.pushState({ rgmxGuard: true }, '', window.location.href);
      guardPushedRef.current = true;
    } else if (!dirty && guardPushedRef.current) {
      guardPushedRef.current = false;
    }
  }, [allowExitRef, dirty, guardPushedRef]);
}

export function useBuilderExitGuard({ adminUrl, onSave }: UseBuilderExitGuardArgs) {
  const dirty = useEditorStore((s) => s.dirty);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const allowExitRef = useRef(false);
  const guardPushedRef = useRef(false);
  const exitTargetRef = useRef<'admin' | 'back'>('admin');
  const openConfirm = useCallback(() => setExitConfirmOpen(true), []);

  useExitListeners(dirty, { allowExitRef, guardPushedRef, exitTargetRef }, openConfirm);

  const navigateAway = useCallback(() => {
    allowExitRef.current = true;
    setExitConfirmOpen(false);
    const onSentinel = Boolean((window.history.state as { rgmxGuard?: boolean } | null)?.rgmxGuard);
    if (exitTargetRef.current === 'back' && onSentinel && window.history.length > 2) {
      window.history.go(-2);
    } else {
      window.location.href = adminUrl;
    }
  }, [adminUrl]);

  const handleRequestExit = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (dirty && !allowExitRef.current) {
        e.preventDefault();
        exitTargetRef.current = 'admin';
        setExitConfirmOpen(true);
      }
    },
    [dirty],
  );

  const handleSaveAndExit = useCallback(async () => {
    await onSave();
    if (!useEditorStore.getState().dirty) navigateAway();
  }, [onSave, navigateAway]);

  return {
    exitConfirmOpen,
    setExitConfirmOpen,
    handleRequestExit,
    handleDiscardAndExit: navigateAway,
    handleSaveAndExit,
  };
}
