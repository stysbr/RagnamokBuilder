import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@radix-ui/react-icons';
import { useEditorStore } from '../store/useEditorStore';
import type { ElementSchema, ElementNode } from '@shared/element';
import { insertDefaultElementTree } from '@shared/elementDefaults';
import type { GlobalStylesState } from '@shared/style';
import type { MotionTimeline } from '@shared/motion';
import type { ReusableComponent } from '@shared/component';
import type { CptSchemaState } from '@shared/cpt';
import type { PageSeoSettings } from '@shared/pageSettings';
import type { RagnamoxApiClient } from '@shared/apiClient';
import { Topbar } from './Topbar';
import { ClientTopbar } from './ClientTopbar';
import { ClientPopover } from './ClientPopover';
import { ClientContentDrawer } from './ClientContentDrawer';
import { StructureTree } from './StructureTree';
import { Inspector } from './Inspector';
import { LiveCanvas } from './LiveCanvas';
import { HoverStateStudio } from './HoverStateStudio';
import { HoverTooltip } from './HoverTooltip';
import { MotionTimelinePanel } from './MotionTimeline/MotionTimelinePanel';
import { PanelErrorBoundary } from './PanelErrorBoundary';
import { ElementPicker } from './ElementPicker';
import { ComponentsPanel } from './ComponentsPanel';
import { GlobalStylesWorkspace } from './GlobalStylesWorkspace';
import { CommandPalette } from './CommandPalette';
import { RevisionsModal } from './RevisionsModal';
import { TemplatesManagerModal } from './TemplatesManagerModal';
import { HtmlImporterModal } from './HtmlImporterModal';
import { PageSettingsModal } from './PageSettingsModal';
import { ExportLibraryModal } from './ExportLibraryModal';
import { IconComponent, IconLayers, IconPlusGrid } from './EditorIcons';
import { getCopy } from '@shared/personality/copy';
import {
  getCleanSaveSpamMessage,
  getComicSansRoast,
  getDeepNestingRoast,
  getImportantCssRoast,
  getMidnightMessage,
  getZIndexRoast,
  pickSaveAck,
  resetCleanSaveSpam,
  setPersonalityJokes,
} from '@shared/personality/roasts';

interface BuilderLayoutProps {
  client: RagnamoxApiClient;
  schemas: ElementSchema[];
  adminUrl: string;
  viewUrl: string;
  initialJokes?: string[];
  jokesNeedsRefresh?: boolean;
  aiConfigured?: boolean;
  aiModel?: string;
}

export function BuilderLayout({
  client,
  schemas,
  adminUrl,
  viewUrl,
  initialJokes = [],
  jokesNeedsRefresh = false,
  aiConfigured = false,
  aiModel,
}: BuilderLayoutProps) {
  const activeTab = useEditorStore((s) => s.activeTab);
  const setActiveTab = useEditorStore((s) => s.setActiveTab);
  const pageId = useEditorStore((s) => s.pageId);
  const setSaving = useEditorStore((s) => s.setSaving);
  const markClean = useEditorStore((s) => s.markClean);
  const hydrate = useEditorStore((s) => s.hydrate);
  const addElement = useEditorStore((s) => s.addElement);
  const selectedId = useEditorStore((s) => s.selectedId);
  const previewMode = useEditorStore((s) => s.previewMode);
  const clientMode = useEditorStore((s) => s.clientMode);
  const clientEditNodeId = useEditorStore((s) => s.clientEditNodeId);
  const setClientEditNodeId = useEditorStore((s) => s.setClientEditNodeId);
  const togglePreviewMode = useEditorStore((s) => s.togglePreviewMode);
  const setPreviewMode = useEditorStore((s) => s.setPreviewMode);
  const showLeftPanel = useEditorStore((s) => s.showLeftPanel);
  const showRightPanel = useEditorStore((s) => s.showRightPanel);
  const toggleLeftPanel = useEditorStore((s) => s.toggleLeftPanel);
  const toggleRightPanel = useEditorStore((s) => s.toggleRightPanel);
  const leftVisible = !clientMode && !previewMode && showLeftPanel;
  const rightVisible = !clientMode && !previewMode && showRightPanel;
  const stateStudioId = useEditorStore((s) => s.stateStudioId);
  const setStateStudioId = useEditorStore((s) => s.setStateStudioId);
  const focusOverlayId = useEditorStore((s) => s.focusOverlayId);
  const setFocusOverlayId = useEditorStore((s) => s.setFocusOverlayId);
  const focusedOverlayNode = useEditorStore((s) => (s.focusOverlayId ? s.elementsById[s.focusOverlayId] ?? null : null));
  const setActivePseudo = useEditorStore((s) => s.setActivePseudo);
  const hasStateStudioTarget = useEditorStore((s) => Boolean(s.stateStudioId && s.elementsById[s.stateStudioId]));
  const stateStudioActive = !clientMode && !previewMode && hasStateStudioTarget && stateStudioId !== null;
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const editingComponentId = useEditorStore((s) => s.editingComponentId);
  const components = useEditorStore((s) => s.components);
  const exitComponentEdit = useEditorStore((s) => s.exitComponentEdit);
  const upsertComponentLocal = useEditorStore((s) => s.upsertComponentLocal);
  const editingComponent = editingComponentId ? components.find((c) => c.id === editingComponentId) ?? null : null;

  const [toast, setToast] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [globalStylesOpen, setGlobalStylesOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [revisionsOpen, setRevisionsOpen] = useState(false);
  const [htmlImportOpen, setHtmlImportOpen] = useState(false);
  const [pageSettingsOpen, setPageSettingsOpen] = useState(false);
  const [pageSwitcherOpen, setPageSwitcherOpen] = useState(false);
  const [clientDrawerOpen, setClientDrawerOpen] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [exportLibraryRootId, setExportLibraryRootId] = useState<string | null | undefined>(undefined);
  const dirty = useEditorStore((s) => s.dirty);
  const allowExitRef = useRef(false);
  const guardPushedRef = useRef(false);
  const exitTargetRef = useRef<'admin' | 'back'>('admin');
  const convertElementToComponent = useEditorStore((s) => s.convertElementToComponent);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((kind: 'ok' | 'error', text: string) => {
    setToast({ kind, text });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, kind === 'error' ? 3600 : 1900);
  }, []);

  useEffect(() => () => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
  }, []);

  useEffect(() => {
    const preloader = document.getElementById('rgmx-builder-preloader');
    if (!preloader) return;
    let removeTimer = 0;
    const raf1 = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        preloader.classList.add('is-done');
        preloader.setAttribute('aria-busy', 'false');
        removeTimer = window.setTimeout(() => {
          preloader.remove();
          document.getElementById('rgmx-preloader-css')?.remove();
        }, 320);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (removeTimer) window.clearTimeout(removeTimer);
    };
  }, []);

  useEffect(() => {
    if (clientMode) return;
    if (initialJokes.length > 0) setPersonalityJokes(initialJokes);

    const midnight = getMidnightMessage(false);
    if (midnight) {
      window.setTimeout(() => showToast('ok', midnight), 1400);
    }

    if (jokesNeedsRefresh) {
      const doRefresh = () => {
        void client
          .post<{ ok: boolean; jokes?: string[] }>('/personality/jokes/refresh', {})
          .then((res) => {
            if (res.ok && Array.isArray(res.jokes) && res.jokes.length > 0) {
              setPersonalityJokes(res.jokes);
            }
          })
          .catch(() => undefined);
      };
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
      if (ric) {
        ric(doRefresh);
      } else {
        window.setTimeout(doRefresh, 2000);
      }
    }

    // Subtle 1x/session roasts when editing styles or nesting deeply (never blocks user actions).
    return useEditorStore.subscribe((next, prev) => {
      if (next.clientMode || next.elementsById === prev.elementsById) return;
      const sel = next.selectedId ? next.elementsById[next.selectedId] : null;
      if (!sel) return;
      const prevSel = prev.selectedId ? prev.elementsById[prev.selectedId] : null;
      if (sel === prevSel) return;

      const s = sel.settings;
      if (s._zIndex !== undefined && s._zIndex !== prevSel?.settings._zIndex) {
        const msg = getZIndexRoast(s._zIndex as string | number, false);
        if (msg) showToast('ok', msg);
      }
      if (typeof s._cssCustom === 'string' && s._cssCustom !== prevSel?.settings._cssCustom) {
        const msg = getImportantCssRoast(s._cssCustom, false);
        if (msg) showToast('ok', msg);
      }
      if (typeof s._fontFamily === 'string' && s._fontFamily !== prevSel?.settings._fontFamily) {
        const msg = getComicSansRoast(s._fontFamily, false);
        if (msg) showToast('ok', msg);
      }
      let depth = 0;
      let cursor: ElementNode | undefined = sel;
      const seen = new Set<string>();
      while (cursor && cursor.parent !== '0' && !seen.has(cursor.id)) {
        seen.add(cursor.id);
        depth += 1;
        cursor = next.elementsById[cursor.parent];
      }
      const nestMsg = getDeepNestingRoast(depth, false);
      if (nestMsg) showToast('ok', nestMsg);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientMode]);

  const handleSave = useCallback(async () => {
    const preState = useEditorStore.getState();
    if (!preState.clientMode && !preState.dirty && !preState.editingComponentId) {
      const spamMsg = getCleanSaveSpamMessage(false);
      showToast('ok', spamMsg ?? getCopy('alreadySaved', false));
      return;
    }
    resetCleanSaveSpam();
    setSaving(true);
    try {
      const state = useEditorStore.getState();
      if (state.clientMode) {
        await client.post(`/pages/${pageId}/content`, { elements: state.getElementsArray() });
        markClean();
        showToast('ok', getCopy('saveSuccess', true));
        return;
      }
      if (state.editingComponentId) {
        const master = state.components.find((c) => c.id === state.editingComponentId);
        if (master) {
          const updated: ReusableComponent = { ...master, elements: state.getElementsArray() };
          upsertComponentLocal(updated);
          await client.post('/components', { component: updated });
          markClean();
          showToast('ok', `Component "${updated.name}" saved & synced across site.`);
        }
        return;
      }
      await Promise.all([
        client.post(`/pages/${pageId}/content`, { elements: state.getElementsArray() }),
        client.post(`/pages/${pageId}/timelines`, { timelines: state.timelines }),
      ]);
      const settingsPayload: Partial<PageSeoSettings> = state.canUnfilteredHtml
        ? state.pageSettings
        : (() => {
            const { page_head_code: _omit, ...rest } = state.pageSettings;
            return rest;
          })();
      const styleResults = await Promise.allSettled([
        client.post(`/pages/${pageId}/settings`, { settings: settingsPayload }),
        client.post('/styles/global-classes', { classes: state.globalStyles.globalClasses }),
        client.post('/styles/variables', { variables: state.globalStyles.variables }),
        client.post('/styles/palettes', { palettes: state.globalStyles.palettes }),
        client.post('/styles/theme-styles', { themeStyles: state.globalStyles.themeStyles }),
        client.post('/styles/breakpoints', { breakpoints: state.globalStyles.breakpoints }),
        client.post('/styles/fonts', { fonts: state.globalStyles.fonts ?? [] }),
      ]);
      const failedStyles = styleResults.filter((r) => r.status === 'rejected');
      if (failedStyles.length > 0) {
        showToast('error', `Page saved, but ${failedStyles.length} settings/global style update(s) were rejected (check JSON-LD or permissions).`);
      } else {
        markClean();
        showToast('ok', pickSaveAck(false));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Save failed.';
      showToast('error', getCopy('saveError', useEditorStore.getState().clientMode, { reason: message }));
    } finally {
      setSaving(false);
    }
  }, [client, markClean, pageId, setSaving, showToast, upsertComponentLocal]);

  const handleReload = async () => {
    try {
      const [contentRes, stylesRes, timelinesRes, compsRes, settingsRes, cptRes] = await Promise.all([
        client.get<{ postId: number; title: string; elements: ElementNode[] }>(`/pages/${pageId}/content`),
        client.get<GlobalStylesState>('/styles/global').catch(() => null),
        client.get<{ timelines: MotionTimeline[] }>(`/pages/${pageId}/timelines`).catch(() => null),
        client.get<{ components: ReusableComponent[] }>('/components').catch(() => null),
        client.get<{ settings: Partial<PageSeoSettings>; canUnfilteredHtml?: boolean }>(`/pages/${pageId}/settings`).catch(() => null),
        client.get<CptSchemaState>('/post-types').catch(() => null),
      ]);
      const current = useEditorStore.getState();
      hydrate({
        pageId: contentRes.postId,
        pageTitle: contentRes.title,
        elements: contentRes.elements,
        globalStyles: stylesRes ?? current.globalStyles,
        cptSchema: cptRes ?? current.cptSchema,
        pageSettings: settingsRes?.settings ?? current.pageSettings,
        canUnfilteredHtml: settingsRes?.canUnfilteredHtml ?? current.canUnfilteredHtml,
        timelines: timelinesRes?.timelines ?? current.timelines,
        components: compsRes?.components ?? current.components,
      });
      showToast('ok', getCopy('syncSuccess', current.clientMode));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sync failed.';
      showToast('error', getCopy('syncError', useEditorStore.getState().clientMode, { reason: message }));
    }
  };

  const handleSaveAsComponent = useCallback(async (elementId: string) => {
    const state = useEditorStore.getState();
    if (state.editingComponentId) return;
    const target = state.elementsById[elementId];
    if (!target || target.name === 'component') return;
    const name = window.prompt('Component name:', target.label || target.name || 'Component');
    if (!name?.trim()) return;
    const created = convertElementToComponent(elementId, name);
    if (created) {
      try {
        await client.post('/components', { component: created });
        showToast('ok', `Saved as component "${created.name}".`);
      } catch {
        showToast('error', 'Created locally, server save failed.');
      }
    }
  }, [client, convertElementToComponent, showToast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const tag = (e.target as HTMLElement | null)?.tagName ?? '';
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSave();
      } else if (clientMode) {
        if (mod && !inInput && e.key.toLowerCase() === 'z' && e.shiftKey) {
          e.preventDefault();
          redo();
        } else if (mod && !inInput && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          undo();
        } else if (e.key === 'Escape' && clientEditNodeId) {
          setClientEditNodeId(null);
        }
        return;
      } else if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        togglePreviewMode();
      } else if (mod && e.key === '\\' && !inInput) {
        e.preventDefault();
        if (e.shiftKey) toggleRightPanel();
        else toggleLeftPanel();
      } else if (e.key === 'Escape' && globalStylesOpen && !inInput) {
        setGlobalStylesOpen(false);
      } else if (e.key === 'Escape' && stateStudioId && !inInput) {
        setStateStudioId(null);
        setActivePseudo('');
      } else if (e.key === 'Escape' && focusOverlayId && !inInput) {
        setFocusOverlayId(null);
      } else if (e.key === 'Escape' && previewMode && !inInput) {
        setPreviewMode(false);
      } else if (mod && !inInput && e.key.toLowerCase() === 'z' && e.shiftKey) {
        e.preventDefault();
        redo();
      } else if (mod && !inInput && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave, redo, undo, clientMode, clientEditNodeId, setClientEditNodeId, previewMode, setPreviewMode, togglePreviewMode, toggleLeftPanel, toggleRightPanel, globalStylesOpen, stateStudioId, setStateStudioId, focusOverlayId, setFocusOverlayId, setActivePseudo]);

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
      setExitConfirmOpen(true);
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  useEffect(() => {
    if (dirty && !guardPushedRef.current && !allowExitRef.current) {
      window.history.pushState({ rgmxGuard: true }, '', window.location.href);
      guardPushedRef.current = true;
    } else if (!dirty && guardPushedRef.current) {
      guardPushedRef.current = false;
    }
  }, [dirty]);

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

  const handleRequestExit = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    if (dirty && !allowExitRef.current) {
      e.preventDefault();
      exitTargetRef.current = 'admin';
      setExitConfirmOpen(true);
    }
  }, [dirty]);

  const handleDiscardAndExit = useCallback(() => {
    navigateAway();
  }, [navigateAway]);

  const handleSaveAndExit = useCallback(async () => {
    await handleSave();
    if (!useEditorStore.getState().dirty) {
      navigateAway();
    }
  }, [handleSave, navigateAway]);

  return (
    <div className={`rgmx-ed-shell ${previewMode ? 'is-preview' : ''} ${clientMode ? 'is-client-mode' : ''}`}>
      {clientMode ? (
        <ClientTopbar
          client={client}
          adminUrl={adminUrl}
          viewUrl={viewUrl}
          pageSwitcherOpen={pageSwitcherOpen}
          drawerOpen={clientDrawerOpen}
          onTogglePageSwitcher={() => setPageSwitcherOpen((v) => !v)}
          onClosePageSwitcher={() => setPageSwitcherOpen(false)}
          onToggleDrawer={() => setClientDrawerOpen((v) => !v)}
          onSave={() => void handleSave()}
          onRequestExit={handleRequestExit}
          onNotify={showToast}
        />
      ) : (
        <Topbar
          client={client}
          schemas={schemas}
          adminUrl={adminUrl}
          viewUrl={viewUrl}
          globalStylesOpen={globalStylesOpen}
          pageSwitcherOpen={pageSwitcherOpen}
          onTogglePageSwitcher={() => setPageSwitcherOpen((v) => !v)}
          onClosePageSwitcher={() => setPageSwitcherOpen(false)}
          onToggleGlobalStyles={() => setGlobalStylesOpen((v) => !v)}
          onOpenRevisions={() => setRevisionsOpen(true)}
          onOpenPageSettings={() => setPageSettingsOpen(true)}
          onSave={() => void handleSave()}
          onReloadFromServer={() => void handleReload()}
          onRequestExit={handleRequestExit}
          onNotify={showToast}
        />
      )}
      {!clientMode && globalStylesOpen ? (
        <GlobalStylesWorkspace
          client={client}
          onClose={() => setGlobalStylesOpen(false)}
          onReloadContent={() => void handleReload()}
          onSaveAsComponent={(id) => void handleSaveAsComponent(id)}
        />
      ) : (
        <>
          {!clientMode && focusedOverlayNode && !editingComponent && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 14px',
                background: 'rgba(56, 189, 248, 0.12)',
                borderBottom: '1px solid rgba(56, 189, 248, 0.35)',
                color: '#7dd3fc',
                fontSize: 11.5,
                flexShrink: 0,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
                Focus View: <strong style={{ color: '#fff' }}>{focusedOverlayNode.label || focusedOverlayNode.name}</strong>
                <span style={{ opacity: 0.78, fontWeight: 400 }}>(#{focusedOverlayNode.id} · isolated preview)</span>
              </span>
              <button type="button" className="rgmx-ed-btn" onClick={() => setFocusOverlayId(null)}>
                ← Back to Page
              </button>
            </div>
          )}
          {!clientMode && editingComponent && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 14px',
                background: 'rgba(57, 255, 102, 0.12)',
                borderBottom: '1px solid var(--rgmx-ui-accent-border)',
                color: 'var(--rgmx-ui-accent-text)',
                fontSize: 11.5,
                flexShrink: 0,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
                <IconComponent size={13} />
                Editing Master Component: <strong style={{ color: '#fff' }}>{editingComponent.name}</strong>
                <span style={{ opacity: 0.75, fontWeight: 400 }}>(changes update all instances)</span>
              </span>
              <div className="rgmx-ed-row">
                <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={() => void handleSave()}>
                  Save Component
                </button>
                <button type="button" className="rgmx-ed-btn" onClick={exitComponentEdit}>
                  ← Back to Page
                </button>
              </div>
            </div>
          )}
          <div className={`rgmx-ed-workspace ${previewMode ? 'is-preview' : ''} ${!leftVisible ? 'is-left-hidden' : ''} ${!rightVisible ? 'is-right-hidden' : ''}`}>
            {!clientMode && (
              <div className={`rgmx-panel-slot rgmx-panel-slot--left ${leftVisible ? 'is-open' : 'is-closed'}`} aria-hidden={!leftVisible}>
                <aside className="rgmx-ed-sidebar">
                  <div className="rgmx-ed-tabs" role="tablist">
                    <button type="button" role="tab" aria-selected={activeTab === 'structure'} className={activeTab === 'structure' ? 'active' : ''} onClick={() => setActiveTab('structure')} title="Structure">
                      <IconLayers size={12} />
                      <span>Structure</span>
                    </button>
                    <button type="button" role="tab" aria-selected={activeTab === 'elements'} className={activeTab === 'elements' ? 'active' : ''} onClick={() => setActiveTab('elements')} title="Elements">
                      <IconPlusGrid size={12} />
                      <span>Elements</span>
                    </button>
                    <button type="button" role="tab" aria-selected={activeTab === 'components'} className={activeTab === 'components' ? 'active' : ''} onClick={() => setActiveTab('components')} title="Components">
                      <IconComponent size={12} />
                      <span>Components</span>
                    </button>
                  </div>
                  {activeTab === 'structure' && (
                    <StructureTree
                      onSaveAsComponent={(id) => void handleSaveAsComponent(id)}
                      onExportLibrary={(id) => setExportLibraryRootId(id)}
                      onNotify={showToast}
                    />
                  )}
                  {activeTab === 'elements' && (
                    <ElementPicker
                      schemas={schemas}
                      onInsert={(schema) =>
                        insertDefaultElementTree(schema.name, schema.label, selectedId ?? '0', addElement)
                      }
                    />
                  )}
                  {activeTab === 'components' && <ComponentsPanel client={client} onNotify={showToast} />}
                </aside>
              </div>
            )}
            {stateStudioActive ? (
              <HoverStateStudio
                elementId={stateStudioId}
                onClose={() => {
                  setStateStudioId(null);
                  setActivePseudo('');
                }}
              />
            ) : (
              <LiveCanvas
                onSaveAsComponent={(id) => void handleSaveAsComponent(id)}
                onOpenTemplates={() => setTemplatesOpen(true)}
                onExportLibrary={(id) => setExportLibraryRootId(id)}
                onNotify={showToast}
              />
            )}
            {!clientMode && (
              <div className={`rgmx-panel-slot rgmx-panel-slot--right ${rightVisible ? 'is-open' : 'is-closed'}`} aria-hidden={!rightVisible}>
                <PanelErrorBoundary name="Inspector">
                  <Inspector
                    client={client}
                    schemas={schemas}
                    aiConfigured={aiConfigured}
                    aiModel={aiModel}
                    adminUrl={adminUrl}
                    onSyncFromServer={handleReload}
                    onNotify={showToast}
                  />
                </PanelErrorBoundary>
              </div>
            )}
            {!clientMode && !previewMode && (
              <>
                <button
                  type="button"
                  className={`rgmx-panel-edge rgmx-panel-edge--left ${leftVisible ? 'is-open' : 'is-closed'}`}
                  onClick={toggleLeftPanel}
                  title={leftVisible ? 'Hide left panel (Ctrl+\\)' : 'Show left panel (Ctrl+\\)'}
                  aria-label={leftVisible ? 'Hide left panel' : 'Show left panel'}
                  aria-expanded={leftVisible}
                >
                  {leftVisible ? <ChevronLeftIcon width={12} height={12} aria-hidden /> : <ChevronRightIcon width={12} height={12} aria-hidden />}
                </button>
                <button
                  type="button"
                  className={`rgmx-panel-edge rgmx-panel-edge--right ${rightVisible ? 'is-open' : 'is-closed'}`}
                  onClick={toggleRightPanel}
                  title={rightVisible ? 'Hide right panel (Ctrl+Shift+\\)' : 'Show right panel (Ctrl+Shift+\\)'}
                  aria-label={rightVisible ? 'Hide right panel' : 'Show right panel'}
                  aria-expanded={rightVisible}
                >
                  {rightVisible ? <ChevronRightIcon width={12} height={12} aria-hidden /> : <ChevronLeftIcon width={12} height={12} aria-hidden />}
                </button>
              </>
            )}
          </div>
          {!clientMode && !previewMode && !stateStudioActive && <MotionTimelinePanel selectedElementId={selectedId} />}
          {clientMode && (
            <ClientContentDrawer
              open={clientDrawerOpen}
              onClose={() => setClientDrawerOpen(false)}
              onPickNode={(id) => setClientEditNodeId(id)}
            />
          )}
          {clientMode && clientEditNodeId && (
            <ClientPopover nodeId={clientEditNodeId} onClose={() => setClientEditNodeId(null)} />
          )}
        </>
      )}
      <CommandPalette
        open={cmdOpen}
        schemas={schemas}
        onClose={() => setCmdOpen(false)}
        onSave={() => void handleSave()}
        onSync={() => void handleReload()}
        onOpenGlobalStyles={() => setGlobalStylesOpen(true)}
        onOpenTemplates={() => setTemplatesOpen(true)}
        onOpenRevisions={() => setRevisionsOpen(true)}
        onOpenHtmlImporter={() => setHtmlImportOpen(true)}
        onOpenPageSwitcher={() => setPageSwitcherOpen(true)}
      />
      <TemplatesManagerModal open={templatesOpen} client={client} onClose={() => setTemplatesOpen(false)} onNotify={showToast} />
      <RevisionsModal open={revisionsOpen} client={client} pageId={pageId} onClose={() => setRevisionsOpen(false)} onNotify={showToast} />
      <HtmlImporterModal open={htmlImportOpen} client={client} onClose={() => setHtmlImportOpen(false)} onNotify={showToast} />
      <PageSettingsModal open={pageSettingsOpen} client={client} onClose={() => setPageSettingsOpen(false)} onNotify={showToast} />
      {exportLibraryRootId !== undefined && (
        <ExportLibraryModal
          key={exportLibraryRootId ?? 'full-page'}
          open
          targetRootId={exportLibraryRootId}
          onClose={() => setExportLibraryRootId(undefined)}
          onNotify={showToast}
        />
      )}
      {exitConfirmOpen && (
        <div className="rgmx-client-popover-backdrop" onClick={() => setExitConfirmOpen(false)} role="presentation">
          <div
            className="rgmx-client-popover"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="rgmx-exit-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rgmx-client-popover__head">
              <strong id="rgmx-exit-title">{getCopy('unsavedTitle', clientMode)}</strong>
              <button type="button" className="rgmx-client-close" onClick={() => setExitConfirmOpen(false)} aria-label="Close">
                ×
              </button>
            </div>
            <div className="rgmx-client-popover__body">
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: 'var(--rgmx-ui-muted, #cbd5e1)' }}>
                {getCopy('unsavedBody', clientMode)}
              </p>
            </div>
            <div className="rgmx-client-popover__foot" style={{ gap: 8 }}>
              <button type="button" className="rgmx-ed-btn" onClick={() => setExitConfirmOpen(false)}>
                Cancel
              </button>
              <button type="button" className="rgmx-ed-btn rgmx-ed-btn--danger" onClick={handleDiscardAndExit}>
                Discard &amp; Leave
              </button>
              <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={() => void handleSaveAndExit()}>
                Save &amp; Leave
              </button>
            </div>
          </div>
        </div>
      )}
      <HoverTooltip />
      {toast && (
        <div role="status" aria-live="polite" className={`rgmx-ed-toast rgmx-ed-toast--${toast.kind}`}>
          {toast.text}
        </div>
      )}
    </div>
  );
}
