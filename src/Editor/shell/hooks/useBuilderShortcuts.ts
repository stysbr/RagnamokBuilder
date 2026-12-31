import { useEffect } from 'react';
import { useEditorStore } from '../../store/useEditorStore';

interface UseBuilderShortcutsArgs {
  clientMode: boolean;
  clientEditNodeId: string | null;
  previewMode: boolean;
  globalStylesOpen: boolean;
  stateStudioId: string | null;
  focusOverlayId: string | null;
  onSave: () => Promise<void> | void;
  onToggleCmd: () => void;
  onCloseGlobalStyles: () => void;
}

function handleUndoRedo(e: KeyboardEvent, undo: () => void, redo: () => void): boolean {
  const mod = e.ctrlKey || e.metaKey;
  if (!mod || e.key.toLowerCase() !== 'z') return false;
  e.preventDefault();
  if (e.shiftKey) redo();
  else undo();
  return true;
}

function dispatchShortcut(e: KeyboardEvent, args: UseBuilderShortcutsArgs): void {
  const mod = e.ctrlKey || e.metaKey;
  const tag = (e.target as HTMLElement | null)?.tagName ?? '';
  const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  const s = useEditorStore.getState();

  if (mod && e.key.toLowerCase() === 's') {
    e.preventDefault();
    void args.onSave();
  } else if (args.clientMode) {
    if (!inInput && handleUndoRedo(e, s.undo, s.redo)) return;
    if (e.key === 'Escape' && args.clientEditNodeId) s.setClientEditNodeId(null);
  } else if (mod && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    args.onToggleCmd();
  } else if (mod && e.shiftKey && e.key.toLowerCase() === 'p') {
    e.preventDefault();
    s.togglePreviewMode();
  } else if (mod && e.key === '\\' && !inInput) {
    e.preventDefault();
    if (e.shiftKey) s.toggleRightPanel();
    else s.toggleLeftPanel();
  } else if (e.key === 'Escape' && !inInput) {
    if (args.globalStylesOpen) args.onCloseGlobalStyles();
    else if (args.stateStudioId) {
      s.setStateStudioId(null);
      s.setActivePseudo('');
    } else if (args.focusOverlayId) s.setFocusOverlayId(null);
    else if (args.previewMode) s.setPreviewMode(false);
  } else if (!inInput) {
    handleUndoRedo(e, s.undo, s.redo);
  }
}

export function useBuilderShortcuts(args: UseBuilderShortcutsArgs): void {
  const {
    clientMode,
    clientEditNodeId,
    previewMode,
    globalStylesOpen,
    stateStudioId,
    focusOverlayId,
    onSave,
    onToggleCmd,
    onCloseGlobalStyles,
  } = args;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) =>
      dispatchShortcut(e, {
        clientMode,
        clientEditNodeId,
        previewMode,
        globalStylesOpen,
        stateStudioId,
        focusOverlayId,
        onSave,
        onToggleCmd,
        onCloseGlobalStyles,
      });
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clientMode, clientEditNodeId, previewMode, globalStylesOpen, stateStudioId, focusOverlayId, onSave, onToggleCmd, onCloseGlobalStyles]);
}
