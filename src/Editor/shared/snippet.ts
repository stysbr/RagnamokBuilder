import type { ElementNode } from '@shared/element';
import type { CssVariableItem, GlobalClassItem, GlobalStylesState } from '@shared/style';
import type { MotionTimeline } from '@shared/motion';

export const SNIPPET_FORMAT = 'ragnamox-snippet';
export const SNIPPET_VERSION = 1;

export interface RagnamoxSnippet {
  format: typeof SNIPPET_FORMAT;
  version: number;
  elements: ElementNode[];
  globalClasses: GlobalClassItem[];
  variables: CssVariableItem[];
  timelines: MotionTimeline[];
}

function makeFreshId(): string {
  return `rgmx_${Math.random().toString(16).slice(2, 8)}`;
}

export function extractElementSubtree(elementsById: Record<string, ElementNode>, rootId: string): ElementNode[] {
  const result: ElementNode[] = [];
  const visited = new Set<string>();
  const walk = (id: string, isRoot: boolean) => {
    const node = elementsById[id];
    if (!node || visited.has(id)) return;
    visited.add(id);
    result.push({
      ...node,
      parent: isRoot ? '0' : node.parent,
      children: [...node.children],
      settings: JSON.parse(JSON.stringify(node.settings)) as Record<string, unknown>,
    });
    for (const childId of node.children) {
      walk(childId, false);
    }
  };
  walk(rootId, true);
  return result;
}

export function exportElementSnippet(
  elementsById: Record<string, ElementNode>,
  rootId: string,
  globalStyles: GlobalStylesState,
  timelines: MotionTimeline[] = [],
): RagnamoxSnippet | null {
  const elements = extractElementSubtree(elementsById, rootId);
  if (elements.length === 0) return null;

  const elementIds = new Set(elements.map((e) => e.id));
  const usedClassNames = new Set<string>();
  const usedClassIds = new Set<string>();
  const serialized = JSON.stringify(elements);

  for (const el of elements) {
    if (typeof el.settings._cssClasses === 'string') {
      for (const cls of el.settings._cssClasses.split(/\s+/)) {
        if (cls.trim()) usedClassNames.add(cls.trim());
      }
    }
    if (Array.isArray(el.settings._cssGlobalClasses)) {
      for (const id of el.settings._cssGlobalClasses) {
        if (typeof id === 'string') usedClassIds.add(id);
      }
    }
  }

  const globalClasses = globalStyles.globalClasses.filter(
    (c) => usedClassNames.has(c.name) || usedClassIds.has(c.id),
  );
  const classJson = JSON.stringify(globalClasses);
  const combinedCssText = `${serialized} ${classJson}`;
  const variables = globalStyles.variables.filter((v) => v.name && combinedCssText.includes(v.name));

  const relatedTimelines = timelines.filter((tl) => {
    const triggerMatch = Boolean(tl.triggerSelector && Array.from(elementIds).some((id) => tl.triggerSelector?.includes(id)));
    const stMatch = Boolean(tl.scrollTrigger?.trigger && Array.from(elementIds).some((id) => tl.scrollTrigger?.trigger.includes(id)));
    const tweenMatch = Array.isArray(tl.tweens) && tl.tweens.some((tw) => {
      if (tw.targetId && elementIds.has(tw.targetId)) return true;
      return Boolean(tw.selector && Array.from(elementIds).some((id) => tw.selector?.includes(id)));
    });
    return triggerMatch || stMatch || tweenMatch;
  });

  return {
    format: SNIPPET_FORMAT,
    version: SNIPPET_VERSION,
    elements,
    globalClasses: JSON.parse(JSON.stringify(globalClasses)) as GlobalClassItem[],
    variables: JSON.parse(JSON.stringify(variables)) as CssVariableItem[],
    timelines: JSON.parse(JSON.stringify(relatedTimelines)) as MotionTimeline[],
  };
}

export function parseSnippetJson(raw: string): RagnamoxSnippet | null {
  try {
    const data = JSON.parse(raw) as Partial<RagnamoxSnippet>;
    if (!data || data.format !== SNIPPET_FORMAT || !Array.isArray(data.elements) || data.elements.length === 0) {
      return null;
    }
    return {
      format: SNIPPET_FORMAT,
      version: typeof data.version === 'number' ? data.version : SNIPPET_VERSION,
      elements: data.elements,
      globalClasses: Array.isArray(data.globalClasses) ? data.globalClasses : [],
      variables: Array.isArray(data.variables) ? data.variables : [],
      timelines: Array.isArray(data.timelines) ? data.timelines : [],
    };
  } catch {
    return null;
  }
}

export function remapSnippetForInsert(snippet: RagnamoxSnippet): {
  elements: ElementNode[];
  timelines: MotionTimeline[];
} {
  const idMap = new Map<string, string>();
  for (const el of snippet.elements) {
    idMap.set(el.id, makeFreshId());
  }

  const elements: ElementNode[] = snippet.elements.map((el) => {
    const nextSettings = JSON.parse(JSON.stringify(el.settings ?? {})) as Record<string, unknown>;
    delete nextSettings._cssId;
    return {
      ...el,
      id: idMap.get(el.id) ?? makeFreshId(),
      parent: el.parent !== '0' && idMap.has(el.parent) ? idMap.get(el.parent)! : '0',
      children: (el.children ?? []).map((cid) => idMap.get(cid) ?? cid).filter((cid) => idMap.size === 0 || snippet.elements.some((e) => idMap.get(e.id) === cid)),
      settings: nextSettings,
    };
  });

  const remapSelector = (sel?: string): string | undefined => {
    if (!sel) return sel;
    let out = sel;
    for (const [oldId, newId] of idMap.entries()) {
      out = out.split(`#${oldId}`).join(`#${newId}`);
    }
    return out;
  };

  const timelines: MotionTimeline[] = snippet.timelines.map((tl) => ({
    ...tl,
    id: `tl_${Math.random().toString(16).slice(2, 8)}`,
    triggerSelector: remapSelector(tl.triggerSelector),
    scrollTrigger: tl.scrollTrigger
      ? { ...tl.scrollTrigger, trigger: remapSelector(tl.scrollTrigger.trigger) ?? tl.scrollTrigger.trigger }
      : null,
    tweens: (tl.tweens ?? []).map((tw) => ({
      ...tw,
      id: `tw_${Math.random().toString(16).slice(2, 8)}`,
      targetId: tw.targetId && idMap.has(tw.targetId) ? idMap.get(tw.targetId)! : tw.targetId,
      selector: remapSelector(tw.selector),
    })),
  }));

  return { elements, timelines };
}
