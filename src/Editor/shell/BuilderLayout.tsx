import { ChevronLeftIcon, ChevronRightIcon } from '@radix-ui/react-icons';
import { useEditorStore } from '../store/useEditorStore';
import type { ElementSchema } from '@shared/element';
import { insertDefaultElementTree } from '@shared/elementDefaults';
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
import { BuilderBanners } from './BuilderBanners';
import { ExitConfirmModal } from './ExitConfirmModal';
import { IconComponent, IconLayers, IconPlusGrid } from './EditorIcons';
import { useBuilderToast } from './hooks/useBuilderToast';
import { useBuilderPersonality, useBuilderPreloader } from './hooks/useBuilderPersonality';
import { useBuilderSaveWorkflow } from './hooks/useBuilderSaveWorkflow';
import { useBuilderPanelLayout } from './hooks/useBuilderPanelLayout';
import { useBuilderShortcuts } from './hooks/useBuilderShortcuts';
import { useBuilderExitGuard } from './hooks/useBuilderExitGuard';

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

interface SidebarProps {
  client: RagnamoxApiClient;
  schemas: ElementSchema[];
  leftVisible: boolean;
  onSaveAsComponent: (id: string) => void;
  onExportLibrary: (id: string) => void;
  onNotify: (kind: 'ok' | 'error', text: string) => void;
}

function BuilderSidebar({ client, schemas, leftVisible, onSaveAsComponent, onExportLibrary, onNotify }: SidebarProps) {
  const activeTab = useEditorStore((s) => s.activeTab);
  const setActiveTab = useEditorStore((s) => s.setActiveTab);
  const selectedId = useEditorStore((s) => s.selectedId);
  const addElement = useEditorStore((s) => s.addElement);
  return (
    <div className={`rgmx-panel-slot rgmx-panel-slot--left ${leftVisible ? 'is-open' : 'is-closed'}`} aria-hidden={!leftVisible}>
      <aside className="rgmx-ed-sidebar">
        <div className="rgmx-ed-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={activeTab === 'structure'} className={activeTab === 'structure' ? 'active' : ''} onClick={() => setActiveTab('structure')} title="Structure">
            <IconLayers size={12} /><span>Structure</span>
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'elements'} className={activeTab === 'elements' ? 'active' : ''} onClick={() => setActiveTab('elements')} title="Elements">
            <IconPlusGrid size={12} /><span>Elements</span>
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'components'} className={activeTab === 'components' ? 'active' : ''} onClick={() => setActiveTab('components')} title="Components">
            <IconComponent size={12} /><span>Components</span>
          </button>
        </div>
        {activeTab === 'structure' && <StructureTree onSaveAsComponent={onSaveAsComponent} onExportLibrary={onExportLibrary} onNotify={onNotify} />}
        {activeTab === 'elements' && <ElementPicker schemas={schemas} onInsert={(schema) => insertDefaultElementTree(schema.name, schema.label, selectedId ?? '0', addElement)} />}
        {activeTab === 'components' && <ComponentsPanel client={client} onNotify={onNotify} />}
      </aside>
    </div>
  );
}

interface EdgeTogglesProps {
  leftVisible: boolean;
  rightVisible: boolean;
  onToggleLeft: () => void;
  onToggleRight: () => void;
}

function PanelEdgeToggles({ leftVisible, rightVisible, onToggleLeft, onToggleRight }: EdgeTogglesProps) {
  return (
    <>
      <button type="button" className={`rgmx-panel-edge rgmx-panel-edge--left ${leftVisible ? 'is-open' : 'is-closed'}`} onClick={onToggleLeft} title={leftVisible ? 'Hide left panel (Ctrl+\\)' : 'Show left panel (Ctrl+\\)'} aria-label={leftVisible ? 'Hide left panel' : 'Show left panel'} aria-expanded={leftVisible}>
        {leftVisible ? <ChevronLeftIcon width={12} height={12} aria-hidden /> : <ChevronRightIcon width={12} height={12} aria-hidden />}
      </button>
      <button type="button" className={`rgmx-panel-edge rgmx-panel-edge--right ${rightVisible ? 'is-open' : 'is-closed'}`} onClick={onToggleRight} title={rightVisible ? 'Hide right panel (Ctrl+Shift+\\)' : 'Show right panel (Ctrl+Shift+\\)'} aria-label={rightVisible ? 'Hide right panel' : 'Show right panel'} aria-expanded={rightVisible}>
        {rightVisible ? <ChevronRightIcon width={12} height={12} aria-hidden /> : <ChevronLeftIcon width={12} height={12} aria-hidden />}
      </button>
    </>
  );
}

interface BuilderHeaderProps {
  client: RagnamoxApiClient;
  schemas: ElementSchema[];
  adminUrl: string;
  viewUrl: string;
  layout: ReturnType<typeof useBuilderPanelLayout>;
  onSave: () => void;
  onReload: () => void;
  onRequestExit: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  onNotify: (kind: 'ok' | 'error', text: string) => void;
}

function BuilderHeader({ client, schemas, adminUrl, viewUrl, layout, onSave, onReload, onRequestExit, onNotify }: BuilderHeaderProps) {
  if (layout.clientMode) {
    return (
      <ClientTopbar
        client={client}
        adminUrl={adminUrl}
        viewUrl={viewUrl}
        pageSwitcherOpen={layout.pageSwitcherOpen}
        drawerOpen={layout.clientDrawerOpen}
        onTogglePageSwitcher={() => layout.setPageSwitcherOpen((v) => !v)}
        onClosePageSwitcher={() => layout.setPageSwitcherOpen(false)}
        onToggleDrawer={() => layout.setClientDrawerOpen((v) => !v)}
        onSave={onSave}
        onRequestExit={onRequestExit}
        onNotify={onNotify}
      />
    );
  }
  return (
    <Topbar
      client={client}
      schemas={schemas}
      adminUrl={adminUrl}
      viewUrl={viewUrl}
      globalStylesOpen={layout.globalStylesOpen}
      pageSwitcherOpen={layout.pageSwitcherOpen}
      onTogglePageSwitcher={() => layout.setPageSwitcherOpen((v) => !v)}
      onClosePageSwitcher={() => layout.setPageSwitcherOpen(false)}
      onToggleGlobalStyles={() => layout.setGlobalStylesOpen((v) => !v)}
      onOpenRevisions={() => layout.setRevisionsOpen(true)}
      onOpenPageSettings={() => layout.setPageSettingsOpen(true)}
      onSave={onSave}
      onReloadFromServer={onReload}
      onRequestExit={onRequestExit}
      onNotify={onNotify}
    />
  );
}

interface BuilderModalsProps {
  client: RagnamoxApiClient;
  schemas: ElementSchema[];
  pageId: number;
  layout: ReturnType<typeof useBuilderPanelLayout>;
  onSave: () => void;
  onReload: () => void;
  onNotify: (kind: 'ok' | 'error', text: string) => void;
}

function BuilderModals({ client, schemas, pageId, layout, onSave, onReload, onNotify }: BuilderModalsProps) {
  return (
    <>
      <CommandPalette open={layout.cmdOpen} schemas={schemas} onClose={() => layout.setCmdOpen(false)} onSave={onSave} onSync={onReload} onOpenGlobalStyles={() => layout.setGlobalStylesOpen(true)} onOpenTemplates={() => layout.setTemplatesOpen(true)} onOpenRevisions={() => layout.setRevisionsOpen(true)} onOpenHtmlImporter={() => layout.setHtmlImportOpen(true)} onOpenPageSwitcher={() => layout.setPageSwitcherOpen(true)} />
      <TemplatesManagerModal open={layout.templatesOpen} client={client} onClose={() => layout.setTemplatesOpen(false)} onNotify={onNotify} />
      <RevisionsModal open={layout.revisionsOpen} client={client} pageId={pageId} onClose={() => layout.setRevisionsOpen(false)} onNotify={onNotify} />
      <HtmlImporterModal open={layout.htmlImportOpen} client={client} onClose={() => layout.setHtmlImportOpen(false)} onNotify={onNotify} />
      <PageSettingsModal open={layout.pageSettingsOpen} client={client} onClose={() => layout.setPageSettingsOpen(false)} onNotify={onNotify} />
      {layout.exportLibraryRootId !== undefined && <ExportLibraryModal key={layout.exportLibraryRootId ?? 'full-page'} open targetRootId={layout.exportLibraryRootId} onClose={() => layout.setExportLibraryRootId(undefined)} onNotify={onNotify} />}
    </>
  );
}

function useBuilderShellState(props: BuilderLayoutProps) {
  const pageId = useEditorStore((s) => s.pageId);
  const selectedId = useEditorStore((s) => s.selectedId);
  const clientEditNodeId = useEditorStore((s) => s.clientEditNodeId);
  const setClientEditNodeId = useEditorStore((s) => s.setClientEditNodeId);
  const focusOverlayId = useEditorStore((s) => s.focusOverlayId);
  const setFocusOverlayId = useEditorStore((s) => s.setFocusOverlayId);
  const focusedOverlayNode = useEditorStore((s) => (s.focusOverlayId ? s.elementsById[s.focusOverlayId] ?? null : null));
  const editingComponentId = useEditorStore((s) => s.editingComponentId);
  const components = useEditorStore((s) => s.components);
  const exitComponentEdit = useEditorStore((s) => s.exitComponentEdit);
  const editingComponent = editingComponentId ? components.find((c) => c.id === editingComponentId) ?? null : null;

  const { toast, showToast } = useBuilderToast();
  const layout = useBuilderPanelLayout();
  const save = useBuilderSaveWorkflow({ client: props.client, pageId, showToast });
  const exit = useBuilderExitGuard({ adminUrl: props.adminUrl, onSave: save.handleSave });

  useBuilderPreloader();
  useBuilderPersonality({ client: props.client, clientMode: layout.clientMode, initialJokes: props.initialJokes ?? [], jokesNeedsRefresh: props.jokesNeedsRefresh ?? false, showToast });
  useBuilderShortcuts({ clientMode: layout.clientMode, clientEditNodeId, previewMode: layout.previewMode, globalStylesOpen: layout.globalStylesOpen, stateStudioId: layout.stateStudioId, focusOverlayId, onSave: save.handleSave, onToggleCmd: () => layout.setCmdOpen((v) => !v), onCloseGlobalStyles: () => layout.setGlobalStylesOpen(false) });

  return { pageId, selectedId, clientEditNodeId, setClientEditNodeId, setFocusOverlayId, focusedOverlayNode, exitComponentEdit, editingComponent, toast, showToast, layout, save, exit };
}

export function BuilderLayout(props: BuilderLayoutProps) {
  const { client, schemas, adminUrl, viewUrl, aiConfigured = false, aiModel } = props;
  const s = useBuilderShellState(props);
  const { layout, save, exit, showToast } = s;
  const triggerSave = () => void save.handleSave();
  const triggerReload = () => void save.handleReload();

  return (
    <div className={`rgmx-ed-shell ${layout.previewMode ? 'is-preview' : ''} ${layout.clientMode ? 'is-client-mode' : ''}`}>
      <BuilderHeader client={client} schemas={schemas} adminUrl={adminUrl} viewUrl={viewUrl} layout={layout} onSave={triggerSave} onReload={triggerReload} onRequestExit={exit.handleRequestExit} onNotify={showToast} />
      {!layout.clientMode && layout.globalStylesOpen ? (
        <GlobalStylesWorkspace client={client} onClose={() => layout.setGlobalStylesOpen(false)} onReloadContent={triggerReload} onSaveAsComponent={(id) => void save.handleSaveAsComponent(id)} />
      ) : (
        <>
          <BuilderBanners clientMode={layout.clientMode} focusedOverlayNode={s.focusedOverlayNode} editingComponent={s.editingComponent} onExitFocus={() => s.setFocusOverlayId(null)} onSaveComponent={triggerSave} onExitComponentEdit={s.exitComponentEdit} />
          <div className={`rgmx-ed-workspace ${layout.previewMode ? 'is-preview' : ''} ${!layout.leftVisible ? 'is-left-hidden' : ''} ${!layout.rightVisible ? 'is-right-hidden' : ''}`}>
            {!layout.clientMode && <BuilderSidebar client={client} schemas={schemas} leftVisible={layout.leftVisible} onSaveAsComponent={(id) => void save.handleSaveAsComponent(id)} onExportLibrary={(id) => layout.setExportLibraryRootId(id)} onNotify={showToast} />}
            {layout.stateStudioActive && layout.stateStudioId ? <HoverStateStudio elementId={layout.stateStudioId} onClose={() => { layout.setStateStudioId(null); layout.setActivePseudo(''); }} /> : <LiveCanvas onSaveAsComponent={(id) => void save.handleSaveAsComponent(id)} onOpenTemplates={() => layout.setTemplatesOpen(true)} onExportLibrary={(id) => layout.setExportLibraryRootId(id)} onNotify={showToast} />}
            {!layout.clientMode && <div className={`rgmx-panel-slot rgmx-panel-slot--right ${layout.rightVisible ? 'is-open' : 'is-closed'}`} aria-hidden={!layout.rightVisible}><PanelErrorBoundary name="Inspector"><Inspector client={client} schemas={schemas} aiConfigured={aiConfigured} aiModel={aiModel} adminUrl={adminUrl} onSyncFromServer={save.handleReload} onNotify={showToast} /></PanelErrorBoundary></div>}
            {!layout.clientMode && !layout.previewMode && <PanelEdgeToggles leftVisible={layout.leftVisible} rightVisible={layout.rightVisible} onToggleLeft={layout.toggleLeftPanel} onToggleRight={layout.toggleRightPanel} />}
          </div>
          {!layout.clientMode && !layout.previewMode && !layout.stateStudioActive && <MotionTimelinePanel selectedElementId={s.selectedId} />}
          {layout.clientMode && <ClientContentDrawer open={layout.clientDrawerOpen} onClose={() => layout.setClientDrawerOpen(false)} onPickNode={(id) => s.setClientEditNodeId(id)} />}
          {layout.clientMode && s.clientEditNodeId && <ClientPopover nodeId={s.clientEditNodeId} onClose={() => s.setClientEditNodeId(null)} />}
        </>
      )}
      <BuilderModals client={client} schemas={schemas} pageId={s.pageId} layout={layout} onSave={triggerSave} onReload={triggerReload} onNotify={showToast} />
      <ExitConfirmModal open={exit.exitConfirmOpen} clientMode={layout.clientMode} onCancel={() => exit.setExitConfirmOpen(false)} onDiscard={exit.handleDiscardAndExit} onSaveAndLeave={() => void exit.handleSaveAndExit()} />
      <HoverTooltip />
      {s.toast && <div role="status" aria-live="polite" className={`rgmx-ed-toast rgmx-ed-toast--${s.toast.kind}`}>{s.toast.text}</div>}
    </div>
  );
}
