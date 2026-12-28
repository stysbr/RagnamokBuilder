import type { ElementNode } from '@shared/element';
import { cloneSubtreeWithFreshIds, extractSubtree, resolvePropValueInSettings, type ReusableComponent } from '@shared/component';
import type { StoreGet, StoreSet } from '../storeTypes';
import { flattenTree, normalizeTree } from './elementsSlice';
import { pushHistory } from './historySlice';
import { resolveInsertParent } from './treeActions';

export function createComponentsActions(set: StoreSet, get: StoreGet) {
  return {
    setComponents: (components: ReusableComponent[]) => set((state) => { state.components = components; }),

    upsertComponentLocal: (component: ReusableComponent) =>
      set((state) => {
        const idx = state.components.findIndex((c) => c.id === component.id);
        if (idx >= 0) state.components[idx] = component;
        else state.components.push(component);
      }),

    deleteComponentLocal: (id: string) =>
      set((state) => {
        state.components = state.components.filter((c) => c.id !== id);
        if (state.editingComponentId === id) {
          state.editingComponentId = null;
          if (state.pageBackup) {
            state.elementsById = state.pageBackup.elementsById;
            state.rootIds = state.pageBackup.rootIds;
            state.selectedId = state.pageBackup.selectedId;
            state.pageBackup = null;
          }
        }
      }),

    convertElementToComponent: (elementId: string, name: string): ReusableComponent | null => {
      const current = get();
      const target = current.elementsById[elementId];
      const cleanName = name.trim();
      if (!target || !cleanName) return null;

      const subtree = extractSubtree(current.elementsById, elementId);
      const id = `cmp_${Math.random().toString(16).slice(2, 8)}`;
      const component: ReusableComponent = {
        id,
        name: cleanName,
        category: 'general',
        elements: subtree,
        properties: [],
      };

      set((state) => {
        pushHistory(state, true);
        state.components.push(component);

        const orig = state.elementsById[elementId];
        if (!orig) return;
        const removeChildren = (nodeId: string) => {
          const n = state.elementsById[nodeId];
          if (!n) return;
          for (const cid of n.children) {
            removeChildren(cid);
            delete state.elementsById[cid];
          }
        };
        removeChildren(elementId);

        const instanceId = `rgmx_${Math.random().toString(16).slice(2, 8)}`;
        const instanceNode: ElementNode = {
          id: instanceId,
          name: 'component',
          parent: orig.parent,
          children: [],
          label: cleanName,
          settings: { component_id: id, props: {} },
        };
        state.elementsById[instanceId] = instanceNode;
        delete state.elementsById[elementId];

        const list = orig.parent !== '0' && state.elementsById[orig.parent]
          ? state.elementsById[orig.parent]!.children
          : state.rootIds;
        const pos = list.indexOf(elementId);
        if (pos >= 0) list[pos] = instanceId;
        else list.push(instanceId);

        state.selectedId = instanceId;
        state.dirty = true;
      });

      return component;
    },

    insertComponentInstance: (componentId: string, parentId = '0') =>
      set((state) => {
        const cmp = state.components.find((c) => c.id === componentId);
        if (!cmp) return;
        pushHistory(state, true);
        const instanceId = `rgmx_${Math.random().toString(16).slice(2, 8)}`;
        const actualParent = resolveInsertParent(state.elementsById, parentId);
        const node: ElementNode = {
          id: instanceId,
          name: 'component',
          parent: actualParent,
          children: [],
          label: cmp.name,
          settings: { component_id: cmp.id, props: {} },
        };
        state.elementsById[instanceId] = node;
        if (actualParent !== '0') state.elementsById[actualParent]!.children.push(instanceId);
        else state.rootIds.push(instanceId);
        state.selectedId = instanceId;
        state.dirty = true;
      }),

    enterComponentEdit: (componentId: string) =>
      set((state) => {
        const cmp = state.components.find((c) => c.id === componentId);
        if (!cmp || state.editingComponentId === componentId) return;

        if (state.editingComponentId) {
          const prevCmp = state.components.find((c) => c.id === state.editingComponentId);
          if (prevCmp) {
            prevCmp.elements = flattenTree(state.elementsById, state.rootIds);
          }
        } else {
          state.pageBackup = JSON.parse(JSON.stringify({
            elementsById: state.elementsById,
            rootIds: state.rootIds,
            selectedId: state.selectedId,
            historyPast: state.historyPast,
            historyFuture: state.historyFuture,
          }));
        }

        const { byId, rootIds } = normalizeTree(cmp.elements);
        state.elementsById = byId;
        state.rootIds = rootIds;
        state.selectedId = rootIds[0] ?? null;
        state.activeClassId = null;
        state.stateStudioId = null;
        state.historyPast = [];
        state.historyFuture = [];
        state.editingComponentId = cmp.id;
        state.activeTab = 'structure';
      }),

    exitComponentEdit: () =>
      set((state) => {
        if (!state.editingComponentId) return;
        const cmp = state.components.find((c) => c.id === state.editingComponentId);
        if (cmp) {
          cmp.elements = flattenTree(state.elementsById, state.rootIds);
        }
        if (state.pageBackup) {
          state.elementsById = state.pageBackup.elementsById;
          state.rootIds = state.pageBackup.rootIds;
          state.selectedId = state.pageBackup.selectedId;
          state.historyPast = state.pageBackup.historyPast;
          state.historyFuture = state.pageBackup.historyFuture;
          state.pageBackup = null;
        }
        state.editingComponentId = null;
        state.activeClassId = null;
        state.stateStudioId = null;
      }),

    unlinkComponentInstance: (elementId: string) =>
      set((state) => {
        const inst = state.elementsById[elementId];
        if (!inst || inst.name !== 'component') return;
        const cid = typeof inst.settings.component_id === 'string' ? inst.settings.component_id : '';
        const cmp = state.components.find((c) => c.id === cid);
        if (!cmp || cmp.elements.length === 0) return;
        pushHistory(state, true);

        const parentId = inst.parent !== '0' && state.elementsById[inst.parent] ? inst.parent : '0';
        const { nodes, rootIds } = cloneSubtreeWithFreshIds(cmp.elements, parentId);
        const propValues = (inst.settings.props && typeof inst.settings.props === 'object'
          ? inst.settings.props
          : {}) as Record<string, unknown>;
        const propDefaults: Record<string, string> = {};
        if (Array.isArray(cmp.properties)) {
          for (const p of cmp.properties) {
            if (p.key && p.defaultValue) propDefaults[p.key] = p.defaultValue;
          }
        }

        const slotChildIds = [...inst.children];
        let slotUsed = false;
        for (const n of nodes) {
          n.settings = resolvePropValueInSettings(n.settings, propValues, propDefaults);
          state.elementsById[n.id] = n;
          if (!slotUsed && n.name === 'slot' && slotChildIds.length > 0) {
            slotUsed = true;
            n.children.push(...slotChildIds);
            for (const scid of slotChildIds) {
              if (state.elementsById[scid]) state.elementsById[scid]!.parent = n.id;
            }
          }
        }
        if (!slotUsed && slotChildIds.length > 0) {
          const removeSubtree = (nodeId: string) => {
            const cur = state.elementsById[nodeId];
            if (!cur) return;
            for (const childId of cur.children) removeSubtree(childId);
            delete state.elementsById[nodeId];
          };
          for (const scid of slotChildIds) removeSubtree(scid);
        }

        const list = parentId !== '0' ? state.elementsById[parentId]!.children : state.rootIds;
        const idx = list.indexOf(elementId);
        if (idx >= 0) list.splice(idx, 1, ...rootIds);
        else list.push(...rootIds);
        delete state.elementsById[elementId];

        state.selectedId = rootIds[0] ?? null;
        state.dirty = true;
      }),
  };
}
