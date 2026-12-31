import { useState } from 'react';
import { useEditorStore } from '../../store/useEditorStore';

export function useBuilderPanelLayout() {
  const previewMode = useEditorStore((s) => s.previewMode);
  const clientMode = useEditorStore((s) => s.clientMode);
  const showLeftPanel = useEditorStore((s) => s.showLeftPanel);
  const showRightPanel = useEditorStore((s) => s.showRightPanel);
  const toggleLeftPanel = useEditorStore((s) => s.toggleLeftPanel);
  const toggleRightPanel = useEditorStore((s) => s.toggleRightPanel);
  const stateStudioId = useEditorStore((s) => s.stateStudioId);
  const setStateStudioId = useEditorStore((s) => s.setStateStudioId);
  const setActivePseudo = useEditorStore((s) => s.setActivePseudo);
  const hasStateStudioTarget = useEditorStore((s) => Boolean(s.stateStudioId && s.elementsById[s.stateStudioId]));

  const [globalStylesOpen, setGlobalStylesOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [revisionsOpen, setRevisionsOpen] = useState(false);
  const [htmlImportOpen, setHtmlImportOpen] = useState(false);
  const [pageSettingsOpen, setPageSettingsOpen] = useState(false);
  const [pageSwitcherOpen, setPageSwitcherOpen] = useState(false);
  const [clientDrawerOpen, setClientDrawerOpen] = useState(false);
  const [exportLibraryRootId, setExportLibraryRootId] = useState<string | null | undefined>(undefined);

  const leftVisible = !clientMode && !previewMode && showLeftPanel;
  const rightVisible = !clientMode && !previewMode && showRightPanel;
  const stateStudioActive = !clientMode && !previewMode && hasStateStudioTarget && stateStudioId !== null;

  return {
    previewMode,
    clientMode,
    leftVisible,
    rightVisible,
    stateStudioId,
    stateStudioActive,
    toggleLeftPanel,
    toggleRightPanel,
    setStateStudioId,
    setActivePseudo,
    globalStylesOpen,
    setGlobalStylesOpen,
    cmdOpen,
    setCmdOpen,
    templatesOpen,
    setTemplatesOpen,
    revisionsOpen,
    setRevisionsOpen,
    htmlImportOpen,
    setHtmlImportOpen,
    pageSettingsOpen,
    setPageSettingsOpen,
    pageSwitcherOpen,
    setPageSwitcherOpen,
    clientDrawerOpen,
    setClientDrawerOpen,
    exportLibraryRootId,
    setExportLibraryRootId,
  };
}
