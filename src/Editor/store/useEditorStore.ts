import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { GlobalStylesState } from '@shared/style';
import { EMPTY_CPT_SCHEMA } from '@shared/cpt';
import { EMPTY_PAGE_SETTINGS, normalizePageSettings } from '@shared/pageSettings';
import { normalizeTree } from './slices/elementsSlice';
import { createHistoryActions } from './slices/historySlice';
import { createTreeActions } from './slices/treeActions';
import { createStyleActions } from './slices/styleActions';
import { createComponentsActions } from './slices/componentsSlice';
import type { EditorStoreState, InspectorTab } from './storeTypes';

export type { EditorStoreState, InspectorTab };

const emptyStyles: GlobalStylesState = { breakpoints: [], variables: [], palettes: [], globalClasses: [], themeStyles: {}, fonts: [] };

export const useEditorStore = create<EditorStoreState>()(
  immer((set, get) => ({
    pageId: 0,
    pageTitle: '',
    elementsById: {},
    rootIds: [],
    selectedId: null,
    hoveredId: null,
    activeBreakpoint: 'desktop',
    activeTab: 'structure',
    inspectorTab: 'style',
    activeClassId: null,
    activePseudo: '',
    showGridOverlay: false,
    previewMode: false,
    clientMode: false,
    clientModeLocked: false,
    clientEditNodeId: null,
    showLeftPanel: true,
    showRightPanel: true,
    stateStudioId: null,
    focusOverlayId: null,
    dirty: false,
    saving: false,
    globalStyles: emptyStyles,
    cptSchema: EMPTY_CPT_SCHEMA,
    pageSettings: { ...EMPTY_PAGE_SETTINGS },
    canUnfilteredHtml: false,
    timelines: [],
    components: [],
    editingComponentId: null,
    pageBackup: null,
    historyPast: [],
    historyFuture: [],
    styleClipboard: null,

    hydrate: (data) =>
      set((state) => {
        const { byId, rootIds } = normalizeTree(data.elements);
        state.pageId = data.pageId;
        state.pageTitle = data.pageTitle;
        state.elementsById = byId;
        state.rootIds = rootIds;
        state.globalStyles = data.globalStyles;
        if (data.cptSchema) state.cptSchema = data.cptSchema;
        if (data.pageSettings !== undefined) state.pageSettings = normalizePageSettings(data.pageSettings);
        if (data.canUnfilteredHtml !== undefined) state.canUnfilteredHtml = Boolean(data.canUnfilteredHtml);
        if (data.clientMode !== undefined) state.clientMode = Boolean(data.clientMode);
        if (data.clientModeLocked !== undefined) state.clientModeLocked = Boolean(data.clientModeLocked);
        if (data.timelines) state.timelines = data.timelines;
        if (data.components) state.components = data.components;
        state.editingComponentId = null;
        state.stateStudioId = null;
        state.focusOverlayId = null;
        state.clientEditNodeId = null;
        state.pageBackup = null;
        state.selectedId = rootIds[0] ?? null;
        state.activeClassId = null;
        state.dirty = false;
      }),

    selectElement: (id) => set((state) => { state.selectedId = id; state.activeClassId = null; }),
    setHoveredElement: (id) => set((state) => { state.hoveredId = id; }),
    setActiveBreakpoint: (bp) => set((state) => { state.activeBreakpoint = bp; }),
    setActiveTab: (tab) => set((state) => { state.activeTab = tab; }),
    setInspectorTab: (tab) => set((state) => { state.inspectorTab = tab; }),
    setActiveClassId: (id) => set((state) => { state.activeClassId = id; }),
    setActivePseudo: (pseudo) => set((state) => { state.activePseudo = pseudo; }),
    setShowGridOverlay: (show) => set((state) => { state.showGridOverlay = show; }),
    setPreviewMode: (preview) => set((state) => { state.previewMode = preview; }),
    togglePreviewMode: () => set((state) => { state.previewMode = !state.previewMode; }),
    setClientMode: (enabled) => set((state) => {
      if (state.clientModeLocked && !enabled) return;
      state.clientMode = enabled;
      if (enabled) {
        state.previewMode = false;
        state.stateStudioId = null;
        state.activePseudo = '';
      } else {
        state.clientEditNodeId = null;
      }
    }),
    setClientEditNodeId: (id) => set((state) => { state.clientEditNodeId = id; }),
    toggleLeftPanel: () => set((state) => {
      if (state.previewMode) {
        state.previewMode = false;
        state.showLeftPanel = true;
      } else {
        state.showLeftPanel = !state.showLeftPanel;
      }
    }),
    toggleRightPanel: () => set((state) => {
      if (state.previewMode) {
        state.previewMode = false;
        state.showRightPanel = true;
      } else {
        state.showRightPanel = !state.showRightPanel;
      }
    }),
    setStateStudioId: (id) => set((state) => { state.stateStudioId = id; }),
    setFocusOverlayId: (id) => set((state) => {
      state.focusOverlayId = id;
      if (id) state.stateStudioId = null;
    }),
    setSaving: (saving) => set((state) => { state.saving = saving; }),
    markClean: () => set((state) => { state.dirty = false; }),
    setTimelines: (timelines) => set((state) => { state.timelines = timelines; state.dirty = true; }),
    setPageSettings: (settings, markDirty = true) => set((state) => { state.pageSettings = normalizePageSettings(settings); if (markDirty) state.dirty = true; }),

    ...createHistoryActions(set),
    ...createTreeActions(set, get),
    ...createStyleActions(set),
    ...createComponentsActions(set, get),
  })),
);
