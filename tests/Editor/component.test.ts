import { describe, expect, it } from 'vitest';
import { cloneSubtreeWithFreshIds, resolvePropValueInSettings } from '@shared/component';
import type { ElementNode } from '@shared/element';

describe('component helpers', () => {
  it('resolves {{prop:key}} with explicit values and defaultValue fallback recursively', () => {
    const settings = {
      text: '{{prop:title}} — {{prop:badge}}',
      _nested: { _color: '{{prop:accent}}' },
    };
    const resolved = resolvePropValueInSettings(
      settings,
      { title: 'Fast', badge: '' },
      { badge: 'NEW', accent: '#39ff66' },
    );
    expect(resolved.text).toBe('Fast — NEW');
    expect((resolved._nested as Record<string, unknown>)._color).toBe('#39ff66');
  });

  it('clones subtree with fresh IDs and strips _cssId', () => {
    const nodes: ElementNode[] = [
      { id: 'c_root', name: 'block', parent: '0', children: ['c_child'], label: 'Root', settings: { _cssId: 'custom-anchor' } },
      { id: 'c_child', name: 'heading', parent: 'c_root', children: [], label: 'Title', settings: { text: 'Hi' } },
    ];
    const cloned = cloneSubtreeWithFreshIds(nodes, 'p_1');
    expect(cloned.rootIds).toHaveLength(1);
    const root = cloned.nodes.find((n) => n.id === cloned.rootIds[0])!;
    expect(root.id).not.toBe('c_root');
    expect(root.parent).toBe('p_1');
    expect(root.settings._cssId).toBeUndefined();
    expect(root.children).toHaveLength(1);
  });
});
