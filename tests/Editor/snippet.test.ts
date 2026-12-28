import { describe, expect, it } from 'vitest';
import { exportElementSnippet, parseSnippetJson, remapSnippetForInsert, SNIPPET_FORMAT } from '@shared/snippet';
import type { ElementNode } from '@shared/element';
import type { GlobalStylesState } from '@shared/style';
import type { MotionTimeline } from '@shared/motion';

describe('snippet helper', () => {
  const byId: Record<string, ElementNode> = {
    rgmx_sec1: {
      id: 'rgmx_sec1',
      name: 'section',
      parent: '0',
      children: ['rgmx_h1'],
      label: 'Hero',
      settings: { _cssClasses: 'hero-box', _background: 'var(--rgmx-bg)' },
    },
    rgmx_h1: {
      id: 'rgmx_h1',
      name: 'heading',
      parent: 'rgmx_sec1',
      children: [],
      label: 'Title',
      settings: { text: 'Hello', _cssId: 'custom-hero-title' },
    },
  };

  const styles: GlobalStylesState = {
    breakpoints: [],
    variables: [
      { id: 'v_bg', name: '--rgmx-bg', value: '#0f172a', category: 'color' },
      { id: 'v_unused', name: '--rgmx-unused', value: '#fff', category: 'color' },
    ],
    palettes: [],
    globalClasses: [
      { id: 'cls_hero', name: 'hero-box', category: 'layout', locked: false, settings: { _padding: '2rem' } },
      { id: 'cls_other', name: 'other-box', category: 'layout', locked: false, settings: {} },
    ],
    themeStyles: {},
    fonts: [],
  };

  const timelines: MotionTimeline[] = [
    {
      id: 'tl_1',
      name: 'Hero Reveal',
      trigger: 'load',
      triggerSelector: '#rgmx_sec1',
      scrollTrigger: null,
      tweens: [
        {
          id: 'tw_1',
          targetId: 'rgmx_h1',
          selector: '#rgmx_h1',
          method: 'from',
          duration: 0.6,
          delay: 0,
          ease: 'power2.out',
          stagger: 0,
        },
      ],
    },
  ];

  it('exports only used classes, variables, and related timelines', () => {
    const snippet = exportElementSnippet(byId, 'rgmx_sec1', styles, timelines);
    expect(snippet).not.toBeNull();
    expect(snippet!.format).toBe(SNIPPET_FORMAT);
    expect(snippet!.elements).toHaveLength(2);
    expect(snippet!.globalClasses.map((c) => c.name)).toEqual(['hero-box']);
    expect(snippet!.variables.map((v) => v.name)).toEqual(['--rgmx-bg']);
    expect(snippet!.timelines).toHaveLength(1);
  });

  it('parses valid snippet JSON and rejects invalid payloads', () => {
    const snippet = exportElementSnippet(byId, 'rgmx_sec1', styles, timelines)!;
    const parsed = parseSnippetJson(JSON.stringify(snippet));
    expect(parsed).not.toBeNull();
    expect(parsed!.elements).toHaveLength(2);
    expect(parseSnippetJson('{"hello":"world"}')).toBeNull();
    expect(parseSnippetJson('not-json')).toBeNull();
  });

  it('remaps element IDs, removes _cssId, and updates timeline targets', () => {
    const snippet = exportElementSnippet(byId, 'rgmx_sec1', styles, timelines)!;
    const remapped = remapSnippetForInsert(snippet);
    expect(remapped.elements).toHaveLength(2);
    const [newSec, newH1] = remapped.elements;
    expect(newSec!.id).not.toBe('rgmx_sec1');
    expect(newH1!.id).not.toBe('rgmx_h1');
    expect(newH1!.parent).toBe(newSec!.id);
    expect(newSec!.children).toEqual([newH1!.id]);
    expect(newH1!.settings._cssId).toBeUndefined();
    expect(remapped.timelines[0]!.triggerSelector).toBe(`#${newSec!.id}`);
    expect(remapped.timelines[0]!.tweens[0]!.targetId).toBe(newH1!.id);
    expect(remapped.timelines[0]!.tweens[0]!.selector).toBe(`#${newH1!.id}`);
  });
});
