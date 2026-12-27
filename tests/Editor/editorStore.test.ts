import { beforeEach, describe, expect, it } from 'vitest';
import { useEditorStore } from '../../src/Editor/store/useEditorStore';
import type { GlobalStylesState } from '@shared/style';

const baseStyles: GlobalStylesState = {
  breakpoints: [{ key: 'desktop', label: 'Desktop', width: 1440, isBase: true, icon: 'desktop' }],
  variables: [],
  palettes: [],
  globalClasses: [],
  themeStyles: {},
  fonts: [],
};

describe('useEditorStore regressions', () => {
  beforeEach(() => {
    useEditorStore.getState().hydrate({
      pageId: 5,
      pageTitle: 'Demo',
      elements: [
        { id: 'sec_1', name: 'section', parent: '0', children: ['hd_1', 'cmp_inst'], label: 'Hero', settings: {} },
        { id: 'hd_1', name: 'heading', parent: 'sec_1', children: [], label: 'H1', settings: { text: 'Hello' } },
        { id: 'cmp_inst', name: 'component', parent: 'sec_1', children: ['orphan_1'], label: 'Card', settings: { component_id: 'cmp_a', props: { title: 'Custom' } } },
        { id: 'orphan_1', name: 'text', parent: 'cmp_inst', children: [], label: 'Slotted', settings: { text: 'Extra' } },
      ],
      globalStyles: baseStyles,
      components: [
        {
          id: 'cmp_a',
          name: 'Card A',
          category: 'general',
          properties: [
            { key: 'title', label: 'Title', defaultValue: 'Default Title' },
            { key: 'sub', label: 'Sub', defaultValue: 'Fallback Sub' },
          ],
          elements: [
            { id: 'ca_wrap', name: 'block', parent: '0', children: ['ca_h'], label: 'Wrap', settings: {} },
            { id: 'ca_h', name: 'heading', parent: 'ca_wrap', children: [], label: 'H', settings: { text: '{{prop:title}} / {{prop:sub}}' } },
          ],
        },
        {
          id: 'cmp_b',
          name: 'Card B',
          category: 'general',
          properties: [],
          elements: [{ id: 'cb_h', name: 'heading', parent: '0', children: [], label: 'B', settings: { text: 'B Orig' } }],
        },
      ],
    });
  });

  it('inserts new element as sibling when selected node is a leaf', () => {
    useEditorStore.getState().addElement(
      { id: 'btn_new', name: 'button', parent: 'hd_1', children: [], label: 'CTA', settings: {} },
      'hd_1',
    );
    const state = useEditorStore.getState();
    expect(state.elementsById.btn_new?.parent).toBe('sec_1');
    expect(state.elementsById.hd_1?.children).toEqual([]);
    expect(state.elementsById.sec_1?.children).toContain('btn_new');
  });

  it('isolates history across component edit mode and preserves edits when switching masters', () => {
    useEditorStore.getState().updateElementSettings('hd_1', { text: 'Page Edit' });
    useEditorStore.getState().enterComponentEdit('cmp_a');
    useEditorStore.getState().updateElementSettings('ca_h', { text: 'Edited A' });
    useEditorStore.getState().enterComponentEdit('cmp_b');
    useEditorStore.getState().exitComponentEdit();

    const state = useEditorStore.getState();
    const cmpA = state.components.find((c) => c.id === 'cmp_a');
    expect(cmpA?.elements.find((e) => e.id === 'ca_h')?.settings.text).toBe('Edited A');
    expect(state.elementsById.hd_1?.settings.text).toBe('Page Edit');
    state.undo();
    expect(useEditorStore.getState().elementsById.hd_1?.settings.text).toBe('Hello');
  });

  it('resolves props and defaults and removes orphaned slot children on unlinkComponentInstance', () => {
    useEditorStore.getState().unlinkComponentInstance('cmp_inst');
    const state = useEditorStore.getState();
    expect(state.elementsById.cmp_inst).toBeUndefined();
    expect(state.elementsById.orphan_1).toBeUndefined();
    const headings = Object.values(state.elementsById).filter((e) => e.name === 'heading' && e.id !== 'hd_1');
    expect(headings).toHaveLength(1);
    expect(headings[0]!.settings.text).toBe('Custom / Fallback Sub');
  });

  it('supports syncing pageSettings without falsely flagging editor dirty', () => {
    const store = useEditorStore.getState();
    store.markClean();
    expect(useEditorStore.getState().dirty).toBe(false);

    store.setPageSettings({ ...store.pageSettings, meta_description: 'Saved remotely' }, false);
    expect(useEditorStore.getState().pageSettings.meta_description).toBe('Saved remotely');
    expect(useEditorStore.getState().dirty).toBe(false);

    store.setPageSettings({ ...useEditorStore.getState().pageSettings, document_title: 'Local draft' });
    expect(useEditorStore.getState().dirty).toBe(true);
  });

  it('defaults canUnfilteredHtml to false and hydrates explicit capability flag', () => {
    expect(useEditorStore.getState().canUnfilteredHtml).toBe(false);

    useEditorStore.getState().hydrate({
      pageId: 5,
      pageTitle: 'Demo',
      elements: [],
      globalStyles: baseStyles,
      canUnfilteredHtml: true,
    });
    expect(useEditorStore.getState().canUnfilteredHtml).toBe(true);

    useEditorStore.getState().hydrate({
      pageId: 5,
      pageTitle: 'Demo',
      elements: [],
      globalStyles: baseStyles,
      canUnfilteredHtml: false,
    });
    expect(useEditorStore.getState().canUnfilteredHtml).toBe(false);
  });
});
