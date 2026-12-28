import type { ElementNode } from '@shared/element';
import { canDropElement, NESTABLE_TYPES, type DropPosition } from '@shared/dnd';
import type { StoreGet, StoreSet } from '../storeTypes';
import { flattenTree } from './elementsSlice';
import { pushHistory } from './historySlice';

export function resolveInsertParent(byId: Record<string, ElementNode>, requestedParentId: string): string {
  if (requestedParentId === '0' || !byId[requestedParentId]) return '0';
  const candidate = byId[requestedParentId]!;
  if (NESTABLE_TYPES.has(candidate.name)) return candidate.id;
  // Leaf node selected: insert as sibling under its parent instead of silently disappearing.
  return candidate.parent !== '0' && byId[candidate.parent] ? candidate.parent : '0';
}

export function createTreeActions(set: StoreSet, get: StoreGet) {
  return {
    addElement: (element: ElementNode, parentId = '0') =>
      set((state) => {
        pushHistory(state);
        const actualParent = resolveInsertParent(state.elementsById, parentId);
        const node: ElementNode = { ...element, parent: actualParent, children: [...element.children] };
        state.elementsById[node.id] = node;
        if (actualParent !== '0' && state.elementsById[actualParent]) {
          state.elementsById[actualParent]!.children.push(node.id);
        } else {
          node.parent = '0';
          state.rootIds.push(node.id);
        }
        state.selectedId = node.id;
        state.dirty = true;
      }),

    appendElements: (elements: ElementNode[]) =>
      set((state) => {
        if (elements.length === 0) return;
        pushHistory(state, true);
        const importedIds = new Set(elements.map((e) => e.id));
        const newRoots: string[] = [];
        for (const el of elements) {
          state.elementsById[el.id] = {
            ...el,
            children: [...el.children],
            settings: { ...el.settings },
          };
          if (el.parent === '0' || !importedIds.has(el.parent)) {
            state.elementsById[el.id]!.parent = '0';
            newRoots.push(el.id);
          }
        }
        state.rootIds.push(...newRoots);
        state.selectedId = newRoots[0] ?? elements[0]!.id;
        state.dirty = true;
      }),

    updateElementSettings: (id: string, patch: Record<string, unknown>) =>
      set((state) => {
        const node = state.elementsById[id];
        if (!node) return;
        pushHistory(state);
        node.settings = { ...node.settings, ...patch };
        state.dirty = true;
      }),

    updateElementLabel: (id: string, label: string) =>
      set((state) => {
        const node = state.elementsById[id];
        if (!node) return;
        node.label = label;
        state.dirty = true;
      }),

    removeElement: (id: string) =>
      set((state) => {
        const target = state.elementsById[id];
        if (!target) return;
        pushHistory(state);
        const removeSubtree = (nodeId: string) => {
          const current = state.elementsById[nodeId];
          if (!current) return;
          for (const childId of current.children) removeSubtree(childId);
          delete state.elementsById[nodeId];
        };
        if (target.parent !== '0' && state.elementsById[target.parent]) {
          state.elementsById[target.parent]!.children = state.elementsById[target.parent]!.children.filter((cid) => cid !== id);
        } else {
          state.rootIds = state.rootIds.filter((rid) => rid !== id);
        }
        removeSubtree(id);
        if (state.selectedId === id) state.selectedId = state.rootIds[0] ?? null;
        state.dirty = true;
      }),

    duplicateElement: (id: string) =>
      set((state) => {
        const source = state.elementsById[id];
        if (!source) return;
        pushHistory(state, true);
        const cloneSubtree = (nodeId: string, newParent: string): string => {
          const orig = state.elementsById[nodeId]!;
          const newId = `rgmx_${Math.random().toString(16).slice(2, 8)}`;
          const newSettings = JSON.parse(JSON.stringify(orig.settings)) as Record<string, unknown>;
          delete newSettings._cssId;
          const childIds = orig.children.map((cid) => cloneSubtree(cid, newId));
          state.elementsById[newId] = {
            id: newId,
            name: orig.name,
            parent: newParent,
            children: childIds,
            label: orig.label ? `${orig.label} (Copy)` : orig.name,
            settings: newSettings,
          };
          return newId;
        };
        const dupId = cloneSubtree(id, source.parent);
        const list = source.parent !== '0' && state.elementsById[source.parent]
          ? state.elementsById[source.parent]!.children
          : state.rootIds;
        const idx = list.indexOf(id);
        list.splice(idx >= 0 ? idx + 1 : list.length, 0, dupId);
        state.selectedId = dupId;
        state.dirty = true;
      }),

    wrapInContainer: (id: string) =>
      set((state) => {
        const target = state.elementsById[id];
        if (!target) return;
        pushHistory(state, true);
        const wrapId = `rgmx_${Math.random().toString(16).slice(2, 8)}`;
        const parentId = target.parent !== '0' && state.elementsById[target.parent] ? target.parent : '0';
        state.elementsById[wrapId] = {
          id: wrapId,
          name: 'container',
          parent: parentId,
          children: [id],
          label: 'Container',
          settings: { _display: 'flex', _direction: 'column', _gap: '1rem' },
        };
        const list = parentId !== '0' ? state.elementsById[parentId]!.children : state.rootIds;
        const idx = list.indexOf(id);
        if (idx >= 0) list[idx] = wrapId;
        else list.push(wrapId);
        target.parent = wrapId;
        state.selectedId = wrapId;
        state.dirty = true;
      }),

    moveElementStep: (id: string, direction: 'up' | 'down') =>
      set((state) => {
        const node = state.elementsById[id];
        if (!node) return;
        const list = node.parent !== '0' && state.elementsById[node.parent] ? state.elementsById[node.parent]!.children : state.rootIds;
        const idx = list.indexOf(id);
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (idx === -1 || swapIdx < 0 || swapIdx >= list.length) return;
        pushHistory(state);
        const tmp = list[idx]!;
        list[idx] = list[swapIdx]!;
        list[swapIdx] = tmp;
        state.dirty = true;
      }),

    moveElementTo: (sourceId: string, targetId: string, position: DropPosition) =>
      set((state) => {
        if (!canDropElement(state.elementsById, sourceId, targetId, position)) return;
        const source = state.elementsById[sourceId];
        const target = state.elementsById[targetId];
        if (!source || !target) return;
        pushHistory(state);

        if (source.parent !== '0' && state.elementsById[source.parent]) {
          state.elementsById[source.parent]!.children = state.elementsById[source.parent]!.children.filter((c) => c !== sourceId);
        } else {
          state.rootIds = state.rootIds.filter((r) => r !== sourceId);
        }

        if (position === 'inside') {
          source.parent = targetId;
          target.children.push(sourceId);
        } else {
          const newParent = target.parent !== '0' && state.elementsById[target.parent] ? target.parent : '0';
          source.parent = newParent;
          const destList = newParent !== '0' ? state.elementsById[newParent]!.children : state.rootIds;
          const targetIdx = destList.indexOf(targetId);
          const insertIdx = position === 'before' ? Math.max(0, targetIdx) : targetIdx + 1;
          destList.splice(insertIdx, 0, sourceId);
        }
        state.dirty = true;
      }),

    toggleHidden: (id: string) =>
      set((state) => {
        const node = state.elementsById[id];
        if (!node) return;
        node.settings._hidden = !node.settings._hidden;
        state.dirty = true;
      }),

    getElementsArray: () => flattenTree(get().elementsById, get().rootIds),
  };
}
