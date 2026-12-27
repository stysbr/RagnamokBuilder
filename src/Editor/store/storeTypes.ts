import type { Draft } from 'immer';
import type { ElementNode } from '@shared/element';
import type { GlobalStylesState, CssVariableItem, GlobalClassItem } from '@shared/style';
import type { MotionTimeline } from '@shared/motion';
import type { ReusableComponent } from '@shared/component';
import type { CptSchemaState } from '@shared/cpt';
import type { PageSeoSettings } from '@shared/pageSettings';
import type { DropPosition } from '@shared/dnd';
import type { PseudoState } from '@shared/styleTarget';
import type { EditorTab } from './slices/elementsSlice';

export interface HistorySnapshot {
  elementsById: Record<string, ElementNode>;
  rootIds: string[];
  globalClasses?: GlobalClassItem[];
}

export type InspectorTab = 'content' | 'style' | 'motion' | 'ai';

export interface EditorStoreState {
  pageId: number;
  pageTitle: string;
  elementsById: Record<string, ElementNode>;
  rootIds: string[];
  selectedId: string | null;
  hoveredId: string | null;
  activeBreakpoint: string;
  activeTab: EditorTab;
  inspectorTab: InspectorTab;
  activeClassId: string | null;
  activePseudo: PseudoState;
  showGridOverlay: boolean;
  previewMode: boolean;
  clientMode: boolean;
  clientModeLocked: boolean;
  clientEditNodeId: string | null;
  showLeftPanel: boolean;
  showRightPanel: boolean;
  stateStudioId: string | null;
  focusOverlayId: string | null;
  dirty: boolean;
  saving: boolean;
  globalStyles: GlobalStylesState;
  cptSchema: CptSchemaState;
  pageSettings: PageSeoSettings;
  canUnfilteredHtml: boolean;
  timelines: MotionTimeline[];
  components: ReusableComponent[];
  editingComponentId: string | null;
  pageBackup: {
    elementsById: Record<string, ElementNode>;
    rootIds: string[];
    selectedId: string | null;
    historyPast: HistorySnapshot[];
    historyFuture: HistorySnapshot[];
  } | null;
  historyPast: HistorySnapshot[];
  historyFuture: HistorySnapshot[];
  styleClipboard: Record<string, unknown> | null;

  hydrate: (data: {
    pageId: number;
    pageTitle: string;
    elements: ElementNode[];
    globalStyles: GlobalStylesState;
    cptSchema?: CptSchemaState;
    pageSettings?: Partial<PageSeoSettings> | null;
    canUnfilteredHtml?: boolean;
    clientMode?: boolean;
    clientModeLocked?: boolean;
    timelines?: MotionTimeline[];
    components?: ReusableComponent[];
  }) => void;
  selectElement: (id: string | null) => void;
  setHoveredElement: (id: string | null) => void;
  setActiveBreakpoint: (bp: string) => void;
  setActiveTab: (tab: EditorTab) => void;
  setInspectorTab: (tab: InspectorTab) => void;
  setActiveClassId: (id: string | null) => void;
  setActivePseudo: (pseudo: PseudoState) => void;
  setShowGridOverlay: (show: boolean) => void;
  setPreviewMode: (preview: boolean) => void;
  togglePreviewMode: () => void;
  setClientMode: (enabled: boolean) => void;
  setClientEditNodeId: (id: string | null) => void;
  toggleLeftPanel: () => void;
  toggleRightPanel: () => void;
  setStateStudioId: (id: string | null) => void;
  setFocusOverlayId: (id: string | null) => void;
  setSaving: (saving: boolean) => void;
  markClean: () => void;

  addElement: (element: ElementNode, parentId?: string) => void;
  appendElements: (elements: ElementNode[]) => void;
  updateElementSettings: (id: string, patch: Record<string, unknown>) => void;
  updateElementLabel: (id: string, label: string) => void;
  removeElement: (id: string) => void;
  duplicateElement: (id: string) => void;
  wrapInContainer: (id: string) => void;
  moveElementStep: (id: string, direction: 'up' | 'down') => void;
  moveElementTo: (sourceId: string, targetId: string, position: DropPosition) => void;
  toggleHidden: (id: string) => void;
  getElementsArray: () => ElementNode[];

  patchActiveStyle: (patch: Record<string, unknown>) => void;
  resetActiveStyleKeys: (keys: string[]) => void;
  attachGlobalClass: (elementId: string, className: string) => void;
  detachGlobalClass: (elementId: string, className: string) => void;
  copyElementStyles: (id: string) => void;
  pasteElementStyles: (id: string) => void;

  undo: () => void;
  redo: () => void;

  setTimelines: (timelines: MotionTimeline[]) => void;
  setPageSettings: (settings: PageSeoSettings, markDirty?: boolean) => void;
  setComponents: (components: ReusableComponent[]) => void;
  upsertComponentLocal: (component: ReusableComponent) => void;
  deleteComponentLocal: (id: string) => void;
  convertElementToComponent: (elementId: string, name: string) => ReusableComponent | null;
  insertComponentInstance: (componentId: string, parentId?: string) => void;
  enterComponentEdit: (componentId: string) => void;
  exitComponentEdit: () => void;
  unlinkComponentInstance: (elementId: string) => void;
  setGlobalStyles: (styles: GlobalStylesState) => void;
  upsertCssVariable: (variable: CssVariableItem) => void;
  deleteCssVariable: (name: string) => void;
  upsertGlobalClass: (cls: GlobalClassItem) => void;
  deleteGlobalClass: (id: string) => void;
  toggleLockGlobalClass: (id: string) => void;
  updateThemeStyleGroup: (group: string, patch: Record<string, unknown>) => void;
}

export type StoreSet = (fn: (state: Draft<EditorStoreState>) => void) => void;
export type StoreGet = () => EditorStoreState;
