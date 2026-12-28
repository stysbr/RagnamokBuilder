import { describe, expect, it } from 'vitest';
import type { ElementNode } from '@shared/element';
import type { ReusableComponent } from '@shared/component';
import {
  getClientContentPreview,
  getClientEditHint,
  isClientEditable,
} from '@shared/clientEditable';

const makeNode = (overrides: Partial<ElementNode>): ElementNode => ({
  id: 'rgmx_1',
  name: 'text',
  parent: '0',
  children: [],
  label: 'Text',
  settings: {},
  ...overrides,
});

describe('clientEditable helpers', () => {
  it('allows text, image, button, and rich content elements', () => {
    expect(isClientEditable(makeNode({ name: 'heading' }))).toBe(true);
    expect(isClientEditable(makeNode({ name: 'text' }))).toBe(true);
    expect(isClientEditable(makeNode({ name: 'button' }))).toBe(true);
    expect(isClientEditable(makeNode({ name: 'image' }))).toBe(true);
    expect(isClientEditable(makeNode({ name: 'rich-text' }))).toBe(true);
  });

  it('blocks layout, code, and locked elements', () => {
    expect(isClientEditable(makeNode({ name: 'section' }))).toBe(false);
    expect(isClientEditable(makeNode({ name: 'code' }))).toBe(false);
    expect(isClientEditable(makeNode({ name: 'custom-html' }))).toBe(false);
    expect(isClientEditable(makeNode({ name: 'heading', settings: { _clientLocked: true } }))).toBe(false);
    expect(isClientEditable(makeNode({ name: 'heading', settings: { _hidden: true } }))).toBe(false);
  });

  it('allows container only when it already has a background image', () => {
    expect(isClientEditable(makeNode({ name: 'section', settings: { _backgroundImage: 'https://example.com/bg.jpg' } }))).toBe(true);
    expect(getClientEditHint(makeNode({ name: 'section', settings: { _backgroundImage: 'https://example.com/bg.jpg' } }))).toContain('background');
  });

  it('allows component instance only when master defines properties', () => {
    const compWithProps: ReusableComponent = {
      id: 'cmp_card',
      name: 'Card',
      category: 'General',
      elements: [],
      properties: [{ key: 'title', label: 'Title', defaultValue: 'Hi' }],
    };
    const compEmpty: ReusableComponent = { id: 'cmp_empty', name: 'Empty', category: 'General', elements: [], properties: [] };
    expect(isClientEditable(makeNode({ name: 'component', settings: { component_id: 'cmp_card' } }), [compWithProps])).toBe(true);
    expect(isClientEditable(makeNode({ name: 'component', settings: { component_id: 'cmp_empty' } }), [compEmpty])).toBe(false);
  });

  it('formats friendly content previews', () => {
    expect(getClientContentPreview(makeNode({ name: 'heading', settings: { text: 'Welcome Home' } }))).toBe('Welcome Home');
    expect(getClientContentPreview(makeNode({ name: 'image', settings: { src: 'https://x.com/hero.webp', alt: 'Hero Banner' } }))).toBe('Hero Banner');
  });
});
