import type { ElementNode } from '@shared/element';

export type EditorTab = 'structure' | 'elements' | 'components';

export interface ElementsSlice {
  elementsById: Record<string, ElementNode>;
  rootIds: string[];
  setElements: (elements: ElementNode[]) => void;
  addElement: (element: ElementNode, parentId?: string) => void;
  updateElementSettings: (id: string, patch: Record<string, unknown>) => void;
  updateElementLabel: (id: string, label: string) => void;
  removeElement: (id: string) => void;
  moveElementStep: (id: string, direction: 'up' | 'down') => void;
  duplicateElement: (id: string) => void;
  getElementsArray: () => ElementNode[];
}

export function normalizeTree(elements: ElementNode[]): {
  byId: Record<string, ElementNode>;
  rootIds: string[];
} {
  const byId: Record<string, ElementNode> = {};
  const rootIds: string[] = [];

  for (const el of elements) {
    byId[el.id] = {
      ...el,
      children: [...el.children],
      settings: { ...el.settings },
    };
  }

  for (const el of elements) {
    if (el.parent === '0' || !byId[el.parent]) {
      rootIds.push(el.id);
    }
  }

  return { byId, rootIds };
}

export function flattenTree(byId: Record<string, ElementNode>, rootIds: string[]): ElementNode[] {
  const result: ElementNode[] = [];
  const visited = new Set<string>();

  const walk = (id: string) => {
    const node = byId[id];
    if (!node || visited.has(id)) return;
    visited.add(id);
    result.push(node);
    for (const childId of node.children) {
      walk(childId);
    }
  };

  for (const rootId of rootIds) {
    walk(rootId);
  }
  return result;
}
