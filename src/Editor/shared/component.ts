import type { ElementNode } from './element';

export interface ComponentPropertyDef {
  key: string;
  label: string;
  defaultValue?: string;
}

export interface ReusableComponent {
  id: string;
  name: string;
  category: string;
  elements: ElementNode[];
  properties: ComponentPropertyDef[];
}

export function extractSubtree(byId: Record<string, ElementNode>, rootId: string): ElementNode[] {
  const out: ElementNode[] = [];
  const visited = new Set<string>();
  const walk = (id: string, parentId: string) => {
    const node = byId[id];
    if (!node || visited.has(id)) return;
    visited.add(id);
    out.push({
      ...node,
      parent: parentId,
      children: [...node.children],
      settings: JSON.parse(JSON.stringify(node.settings)) as Record<string, unknown>,
    });
    for (const cid of node.children) {
      walk(cid, id);
    }
  };
  walk(rootId, '0');
  return out;
}

export function cloneSubtreeWithFreshIds(
  elements: ElementNode[],
  targetParentId: string,
): { nodes: ElementNode[]; rootIds: string[] } {
  const idMap = new Map<string, string>();
  for (const el of elements) {
    idMap.set(el.id, `rgmx_${Math.random().toString(16).slice(2, 8)}`);
  }
  const byOldId = new Map(elements.map((e) => [e.id, e]));
  const rootIds: string[] = [];
  const nodes: ElementNode[] = elements.map((el) => {
    const newId = idMap.get(el.id)!;
    const isRoot = el.parent === '0' || !byOldId.has(el.parent);
    if (isRoot) rootIds.push(newId);
    const settings = JSON.parse(JSON.stringify(el.settings)) as Record<string, unknown>;
    delete settings._cssId;
    return {
      ...el,
      id: newId,
      parent: isRoot ? targetParentId : (idMap.get(el.parent) ?? targetParentId),
      children: el.children.map((cid) => idMap.get(cid)).filter((v): v is string => Boolean(v)),
      settings,
    };
  });
  return { nodes, rootIds };
}

export function resolvePropValueInSettings(
  settings: Record<string, unknown>,
  props: Record<string, unknown>,
  defaults: Record<string, string> = {},
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(settings)) {
    if (typeof v === 'string' && v.includes('{{prop:')) {
      out[k] = v.replace(/\{\{prop:([a-zA-Z0-9_-]+)\}\}/g, (_m, key: string) => {
        const val = props[key];
        if (val !== undefined && val !== null && String(val) !== '') return String(val);
        return defaults[key] ?? '';
      });
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      out[k] = resolvePropValueInSettings(v as Record<string, unknown>, props, defaults);
    } else {
      out[k] = v;
    }
  }
  return out;
}
