import { describe, expect, it } from 'vitest';
import { buildAiElementContext, type ElementNode } from '@shared/element';

describe('buildAiElementContext', () => {
  it('formats unique element ID and metadata for AI agent prompts', () => {
    const node: ElementNode = {
      id: 'rgmx_a1b2c3',
      name: 'heading',
      parent: 'rgmx_sec001',
      children: [],
      label: 'Hero Title',
      settings: {
        text: 'Hello',
        _cssGlobalClasses: ['cls_hero_title', 'text-xl'],
      },
    };

    const output = buildAiElementContext(42, node);
    expect(output).toContain('page_id: 42');
    expect(output).toContain('element_id: rgmx_a1b2c3');
    expect(output).toContain('element_type: heading');
    expect(output).toContain('parent_id: rgmx_sec001');
    expect(output).toContain('label: Hero Title');
    expect(output).toContain('global_classes: cls_hero_title, text-xl');
  });
});
