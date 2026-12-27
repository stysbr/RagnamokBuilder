import type { Draft } from 'immer';
import type { CssVariableItem, GlobalClassItem, GlobalStylesState } from '@shared/style';
import { deleteScopedKey, patchScopedSettings } from '@shared/styleTarget';
import type { EditorStoreState, StoreSet } from '../storeTypes';
import { pushHistory } from './historySlice';

const NON_STYLE_KEYS = new Set(['_hidden', '_locked', '_cssId', '_attributes', '_hasLoop', '_query', '_conditions', '_interactions']);

function isBaseBp(state: Draft<EditorStoreState>): boolean {
  const bp = state.globalStyles.breakpoints.find((b) => b.key === state.activeBreakpoint);
  return !bp || bp.isBase;
}

export function createStyleActions(set: StoreSet) {
  return {
    patchActiveStyle: (patch: Record<string, unknown>) =>
      set((state) => {
        const baseBp = isBaseBp(state);
        if (state.activeClassId) {
          const cls = state.globalStyles.globalClasses.find((c) => c.id === state.activeClassId);
          if (!cls || cls.locked) return;
          pushHistory(state);
          cls.settings = patchScopedSettings(cls.settings, patch, state.activeBreakpoint, baseBp, state.activePseudo);
          state.dirty = true;
          return;
        }
        const node = state.selectedId ? state.elementsById[state.selectedId] : undefined;
        if (!node) return;
        pushHistory(state);
        node.settings = patchScopedSettings(node.settings, patch, state.activeBreakpoint, baseBp, state.activePseudo);
        state.dirty = true;
      }),

    resetActiveStyleKeys: (keys: string[]) =>
      set((state) => {
        const baseBp = isBaseBp(state);
        if (state.activeClassId) {
          const cls = state.globalStyles.globalClasses.find((c) => c.id === state.activeClassId);
          if (!cls || cls.locked) return;
          pushHistory(state);
          for (const k of keys) cls.settings = deleteScopedKey(cls.settings, k, state.activeBreakpoint, baseBp, state.activePseudo);
          state.dirty = true;
          return;
        }
        const node = state.selectedId ? state.elementsById[state.selectedId] : undefined;
        if (!node) return;
        pushHistory(state);
        for (const k of keys) node.settings = deleteScopedKey(node.settings, k, state.activeBreakpoint, baseBp, state.activePseudo);
        state.dirty = true;
      }),

    attachGlobalClass: (elementId: string, className: string) =>
      set((state) => {
        const clean = className.trim().replace(/^\./, '').replace(/[^a-zA-Z0-9_-]/g, '-');
        const node = state.elementsById[elementId];
        if (!clean || !node) return;
        let cls = state.globalStyles.globalClasses.find((c) => c.name === clean);
        if (!cls) {
          cls = { id: `cls_${clean}`, name: clean, category: 'general', locked: false, settings: {} };
          state.globalStyles.globalClasses.push(cls);
        }
        const list = (typeof node.settings._cssClasses === 'string' ? node.settings._cssClasses.split(/\s+/) : []).filter(Boolean);
        if (!list.includes(clean)) {
          list.push(clean);
          node.settings._cssClasses = list.join(' ');
        }
        state.activeClassId = cls.id;
        state.dirty = true;
      }),

    detachGlobalClass: (elementId: string, className: string) =>
      set((state) => {
        const node = state.elementsById[elementId];
        if (!node) return;
        const list = (typeof node.settings._cssClasses === 'string' ? node.settings._cssClasses.split(/\s+/) : []).filter((c) => c && c !== className);
        node.settings._cssClasses = list.join(' ');
        const cls = state.globalStyles.globalClasses.find((c) => c.name === className);
        if (cls && state.activeClassId === cls.id) state.activeClassId = null;
        state.dirty = true;
      }),

    copyElementStyles: (id: string) =>
      set((state) => {
        const node = state.elementsById[id];
        if (!node) return;
        const copy: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(node.settings)) {
          if (k.startsWith('_') && !NON_STYLE_KEYS.has(k)) copy[k] = JSON.parse(JSON.stringify(v));
        }
        state.styleClipboard = copy;
      }),

    pasteElementStyles: (id: string) =>
      set((state) => {
        const node = state.elementsById[id];
        if (!node || !state.styleClipboard) return;
        pushHistory(state);
        node.settings = { ...node.settings, ...JSON.parse(JSON.stringify(state.styleClipboard)) };
        state.dirty = true;
      }),

    setGlobalStyles: (styles: GlobalStylesState) => set((state) => { state.globalStyles = styles; state.dirty = true; }),

    upsertCssVariable: (variable: CssVariableItem) =>
      set((state) => {
        const idx = state.globalStyles.variables.findIndex((v) => v.name === variable.name);
        if (idx >= 0) state.globalStyles.variables[idx] = variable;
        else state.globalStyles.variables.push(variable);
        state.dirty = true;
      }),

    deleteCssVariable: (name: string) =>
      set((state) => {
        state.globalStyles.variables = state.globalStyles.variables.filter((v) => v.name !== name);
        state.dirty = true;
      }),

    upsertGlobalClass: (cls: GlobalClassItem) =>
      set((state) => {
        const idx = state.globalStyles.globalClasses.findIndex((c) => c.id === cls.id || c.name === cls.name);
        if (idx >= 0) state.globalStyles.globalClasses[idx] = cls;
        else state.globalStyles.globalClasses.push(cls);
        state.dirty = true;
      }),

    deleteGlobalClass: (id: string) =>
      set((state) => {
        state.globalStyles.globalClasses = state.globalStyles.globalClasses.filter((c) => c.id !== id);
        if (state.activeClassId === id) state.activeClassId = null;
        state.dirty = true;
      }),

    toggleLockGlobalClass: (id: string) =>
      set((state) => {
        const cls = state.globalStyles.globalClasses.find((c) => c.id === id);
        if (!cls) return;
        cls.locked = !cls.locked;
        state.dirty = true;
      }),

    updateThemeStyleGroup: (group: string, patch: Record<string, unknown>) =>
      set((state) => {
        const existing = state.globalStyles.themeStyles[group] ?? {};
        state.globalStyles.themeStyles[group] = { ...existing, ...patch };
        state.dirty = true;
      }),
  };
}
