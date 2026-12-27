import { describe, expect, it } from 'vitest';
import { canDropElement, computeDropPosition } from '@shared/dnd';
import type { ElementNode } from '@shared/element';

const byId: Record<string, ElementNode> = {
  sec: { id: 'sec', name: 'section', parent: '0', children: ['con'], label: 'Section', settings: {} },
  con: { id: 'con', name: 'container', parent: 'sec', children: ['hdr'], label: 'Container', settings: {} },
  hdr: { id: 'hdr', name: 'heading', parent: 'con', children: [], label: 'Heading', settings: {} },
};

describe('dnd helpers', () => {
  it('blocks dropping parent into its own descendant (cycle guard)', () => {
    expect(canDropElement(byId, 'sec', 'con', 'inside')).toBe(false);
    expect(canDropElement(byId, 'sec', 'hdr', 'after')).toBe(false);
  });

  it('blocks dropping inside non-nestable elements', () => {
    expect(canDropElement(byId, 'con', 'hdr', 'inside')).toBe(false);
    expect(canDropElement(byId, 'hdr', 'sec', 'inside')).toBe(true);
  });

  it('computes before/inside/after drop zones accurately', () => {
    expect(computeDropPosition(10, 0, 100, true)).toBe('before');
    expect(computeDropPosition(50, 0, 100, true)).toBe('inside');
    expect(computeDropPosition(90, 0, 100, true)).toBe('after');
    expect(computeDropPosition(40, 0, 100, false)).toBe('before');
    expect(computeDropPosition(60, 0, 100, false)).toBe('after');
  });
});
