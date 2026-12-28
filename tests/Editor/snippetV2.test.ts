import { describe, expect, it } from 'vitest';
import { buildLibraryPackageV2 } from '../../src/Editor/shared/snippetV2';
import { parseSnippetJson } from '../../src/Editor/shared/snippet';
import type { ElementNode } from '../../src/Editor/shared/element';
import type { GlobalStylesState } from '../../src/Editor/shared/style';

describe('snippetV2 buildLibraryPackageV2', () => {
  it('strips raw PHP, clears sensitive form endpoints, detects local URLs, and stays parseable', () => {
    const elementsById: Record<string, ElementNode> = {
      sec_1: {
        id: 'sec_1',
        name: 'section',
        parent: '0',
        children: ['code_1', 'form_1', 'img_1'],
        label: 'Hero',
        settings: { _cssClasses: 'hero-box' },
      },
      code_1: {
        id: 'code_1',
        name: 'code',
        parent: 'sec_1',
        children: [],
        label: 'Snippet',
        settings: {
          execute_php: true,
          php: 'echo "secret";',
          html: '<div>hi <?php echo 1; ?></div>',
          css: '.x{color:var(--rgmx-accent)}',
          js: 'console.log(1)',
        },
      },
      form_1: {
        id: 'form_1',
        name: 'form',
        parent: 'sec_1',
        children: [],
        label: 'Lead Form',
        settings: {
          webhook_url: 'https://hooks.example.com/secret',
          email_to: 'owner@example.com',
        },
      },
      img_1: {
        id: 'img_1',
        name: 'image',
        parent: 'sec_1',
        children: [],
        label: 'Preview',
        settings: {
          src: 'http://100.64.0.1:8088/wp-content/uploads/demo.png',
        },
      },
    };

    const globalStyles: GlobalStylesState = {
      breakpoints: [],
      palettes: [],
      themeStyles: {},
      variables: [
        { id: 'v1', name: '--rgmx-accent', value: '#39ff66', category: 'color' },
        { id: 'v2', name: '--unused-var', value: '#000', category: 'color' },
      ],
      globalClasses: [
        { id: 'c1', name: 'hero-box', category: 'ui', locked: false, settings: {} },
        { id: 'c2', name: 'unused-cls', category: 'ui', locked: false, settings: {} },
      ],
      fonts: [],
    };

    const res = buildLibraryPackageV2({
      elementsById,
      rootIds: ['sec_1'],
      targetRootId: 'sec_1',
      globalStyles,
      timelines: [],
      components: [],
      meta: {
        title: 'Hero Test',
        description: 'desc',
        kind: 'section',
        category: 'hero',
        tags: ['Dark', 'GSAP'],
        license: 'free-mit',
      },
    });

    expect(res).not.toBeNull();
    const { pkg, report } = res!;
    expect(pkg.version).toBe(2);
    expect(pkg.security.containsPhp).toBe(false);
    expect(pkg.security.containsCustomHtml).toBe(true);
    expect(pkg.security.containsJs).toBe(true);
    expect(report.phpStrippedCount).toBe(2);
    expect(report.sensitiveFieldsCleared).toBe(2);
    expect(report.localUrlsDetected).toContain('http://100.64.0.1:8088/wp-content/uploads/demo.png');

    const codeEl = pkg.elements.find((e) => e.id === 'code_1')!;
    expect(codeEl.settings.execute_php).toBeUndefined();
    expect(codeEl.settings.php).toBeUndefined();
    expect(codeEl.settings.html).not.toContain('<?php');

    const formEl = pkg.elements.find((e) => e.id === 'form_1')!;
    expect(formEl.settings.webhook_url).toBe('');
    expect(formEl.settings.email_to).toBe('');

    expect(pkg.globalClasses.map((c) => c.name)).toEqual(['hero-box']);
    expect(pkg.variables.map((v) => v.name)).toEqual(['--rgmx-accent']);

    // Backward-compatible with existing parseSnippetJson v1 importer.
    const parsed = parseSnippetJson(JSON.stringify(pkg));
    expect(parsed).not.toBeNull();
    expect(parsed!.elements.length).toBe(4);
  });

  it('sanitizes bundled components, php_signature, short PHP tags, svg.html, rich-text, and url()-wrapped _backgroundImage', () => {
    const elementsById: Record<string, ElementNode> = {
      sec_2: {
        id: 'sec_2',
        name: 'section',
        parent: '0',
        children: ['svg_1', 'rt_1', 'cmp_1'],
        label: 'Section',
        settings: { _backgroundImage: 'url("http://100.64.0.1:8088/uploads/bg.jpg")' },
      },
      svg_1: {
        id: 'svg_1',
        name: 'svg',
        parent: 'sec_2',
        children: [],
        label: 'Icon',
        settings: { html: '<svg onload="alert(1)"><?= "bad" ?></svg>' },
      },
      rt_1: {
        id: 'rt_1',
        name: 'rich-text',
        parent: 'sec_2',
        children: [],
        label: 'Copy',
        settings: { content: '<p>Hello <? echo 1; ?><script>x()</script></p>' },
      },
      cmp_1: {
        id: 'cmp_1',
        name: 'component',
        parent: 'sec_2',
        children: [],
        label: 'Card',
        settings: { component_id: 'cmp_card' },
      },
    };

    const res = buildLibraryPackageV2({
      elementsById,
      rootIds: ['sec_2'],
      targetRootId: 'sec_2',
      globalStyles: { breakpoints: [], palettes: [], themeStyles: {}, variables: [], globalClasses: [], fonts: [] },
      timelines: [],
      components: [
        {
          id: 'cmp_card',
          name: 'Card',
          category: 'ui',
          properties: [],
          elements: [
            {
              id: 'cmp_code',
              name: 'code',
              parent: '0',
              children: [],
              label: 'Code',
              settings: { php_signature: 'sig_abc', php: 'echo 1;', html: '<div>ok</div>' },
            },
          ],
        },
      ],
      meta: { title: 'Deep Sanitize', description: '', kind: 'section', category: 'ui', tags: [], license: 'free-mit' },
    });

    expect(res).not.toBeNull();
    const { pkg, report } = res!;
    expect(pkg.security.containsPhp).toBe(false);
    expect(pkg.security.containsJs).toBe(true);
    expect(report.localUrlsDetected).toContain('http://100.64.0.1:8088/uploads/bg.jpg');
    expect(pkg.elements.find((e) => e.id === 'svg_1')?.settings.html).not.toContain('<?=');
    expect(pkg.elements.find((e) => e.id === 'rt_1')?.settings.content).not.toContain('<?');
    const bundledCode = pkg.components[0]?.elements[0];
    expect(bundledCode?.settings.php_signature).toBeUndefined();
    expect(bundledCode?.settings.php).toBeUndefined();
  });
});
