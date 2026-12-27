import { describe, expect, it } from 'vitest';
import { buildDefaultElementTree } from '@shared/elementDefaults';

describe('buildDefaultElementTree (Bricks-style auto-seed)', () => {
  it('seeds offcanvas with content block, nav-menu, and wired close toggle', () => {
    const nodes = buildDefaultElementTree('offcanvas', 'Offcanvas', '0');
    expect(nodes[0]!.name).toBe('offcanvas');
    expect(nodes.some((n) => n.name === 'block' && n.label === 'Content')).toBe(true);
    expect(nodes.some((n) => n.name === 'nav-menu')).toBe(true);
    const closeToggle = nodes.find((n) => n.name === 'toggle');
    expect(closeToggle).toBeDefined();
    expect(JSON.stringify(closeToggle?.settings._interactions ?? [])).toContain(`#${nodes[0]!.id}`);
  });

  it('seeds dropdown, accordion, tabs, nav-nested, section, and form with children', () => {
    expect(buildDefaultElementTree('dropdown', 'Dropdown', '0').length).toBeGreaterThanOrEqual(4);
    expect(buildDefaultElementTree('accordion-nested', 'Accordion', '0').length).toBeGreaterThanOrEqual(5);
    expect(buildDefaultElementTree('tabs-nested', 'Tabs', '0').length).toBeGreaterThanOrEqual(7);
    expect(buildDefaultElementTree('nav-nested', 'Nav', '0').length).toBeGreaterThanOrEqual(5);
    expect(buildDefaultElementTree('section', 'Section', '0').map((n) => n.name)).toEqual(['section', 'container']);
    expect(buildDefaultElementTree('form', 'Form', '0').some((n) => n.name === 'form-submit')).toBe(true);
  });

  it('populates friendly defaults for heading, text, and button', () => {
    expect(buildDefaultElementTree('heading', 'Heading', '0')[0]!.settings.text).toBeTruthy();
    expect(buildDefaultElementTree('text', 'Text', '0')[0]!.settings.text).toBeTruthy();
    expect(buildDefaultElementTree('button', 'Button', '0')[0]!.settings.text).toBeTruthy();
  });
});
