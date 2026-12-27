import type { ElementNode } from './element';

export type DropPosition = 'before' | 'inside' | 'after';

export const NESTABLE_TYPES = new Set<string>([
  'section',
  'container',
  'block',
  'div',
  'slot',
  'component',
  'accordion-nested',
  'tabs-nested',
  'offcanvas',
  'dropdown',
  'nav-nested',
  'form',
  'form-field-group',
]);

export function isDescendant(
  byId: Record<string, ElementNode>,
  ancestorId: string,
  candidateId: string,
): boolean {
  let cursor: string | undefined = byId[candidateId]?.parent;
  const seen = new Set<string>();
  while (cursor && cursor !== '0' && !seen.has(cursor)) {
    if (cursor === ancestorId) return true;
    seen.add(cursor);
    cursor = byId[cursor]?.parent;
  }
  return false;
}

export function canDropElement(
  byId: Record<string, ElementNode>,
  sourceId: string,
  targetId: string,
  position: DropPosition,
): boolean {
  if (!sourceId || !targetId || sourceId === targetId) return false;
  const target = byId[targetId];
  if (!target) return false;
  if (isDescendant(byId, sourceId, targetId)) return false;
  if (position === 'inside' && !NESTABLE_TYPES.has(target.name)) return false;
  return true;
}

export function computeDropPosition(
  clientY: number,
  rectTop: number,
  rectHeight: number,
  isNestable: boolean,
): DropPosition {
  const ratio = rectHeight > 0 ? (clientY - rectTop) / rectHeight : 0.5;
  if (isNestable) {
    if (ratio < 0.25) return 'before';
    if (ratio > 0.75) return 'after';
    return 'inside';
  }
  return ratio < 0.5 ? 'before' : 'after';
}
