import { describe, expect, it } from 'vitest';
import { compilePreviewStylesheet } from '@shared/cssCompiler';
import type { ElementNode } from '@shared/element';
import type { GlobalStylesState } from '@shared/style';

describe('compilePreviewStylesheet', () => {
  it('compiles CSS variables, global classes, and element rules', () => {
    const elements: ElementNode[] = [
      {
        id: 'rgmx_hero01',
        name: 'section',
        parent: '0',
        children: [],
        label: 'Hero',
        settings: {
          _display: 'flex',
          _backgroundColor: 'var(--bg)',
          _padding: { top: '4rem', bottom: '4rem' },
        },
      },
    ];
    const styles: GlobalStylesState = {
      breakpoints: [],
      variables: [{ id: 'bg', name: '--bg', value: '#0f172a', category: 'color' }],
      palettes: [],
      globalClasses: [{ id: 'cls_card', name: 'card', category: 'ui', locked: false, settings: { _borderRadius: '8px' } }],
      themeStyles: {},
      fonts: [],
    };

    const css = compilePreviewStylesheet(elements, styles);
    expect(css).toContain('--bg: #0f172a;');
    expect(css).toContain('.card {');
    expect(css).toContain('#rgmx_hero01 {');
    expect(css).toContain('padding-top: 4rem;');
  });

  it('handles top-level %root% custom CSS, _cssId selector, </style> stripping, and responsive pseudo rules', () => {
    const elements: ElementNode[] = [
      {
        id: 'rgmx_box01',
        name: 'block',
        parent: '0',
        children: [],
        label: 'Box',
        settings: {
          _cssId: 'hero-anchor',
          _content: '""',
          _cssCustom: '%root% { border: 1px solid red; } </style><script>alert(1)</script>',
          _breakpoints: {
            tablet_portrait: {
              _gap: '1rem',
              _pseudo: {
                ':hover': { _color: '#fff' },
              },
            },
          },
        },
      },
    ];
    const styles: GlobalStylesState = {
      breakpoints: [
        { key: 'desktop', label: 'Desktop', width: 1440, isBase: true, icon: 'desktop' },
        { key: 'tablet_portrait', label: 'Tablet', width: 991, isBase: false, icon: 'tablet' },
      ],
      variables: [],
      palettes: [],
      globalClasses: [],
      themeStyles: {},
      fonts: [],
    };

    const css = compilePreviewStylesheet(elements, styles);
    expect(css).toContain('[data-rgmx-id="rgmx_box01"]');
    expect(css).toContain('[data-rgmx-id="rgmx_box01"] { border: 1px solid red; }');
    expect(css).not.toContain('</style>');
    expect(css).toContain('@media (max-width: 991px)');
    expect(css).toContain('[data-rgmx-id="rgmx_box01"]:hover');
  });

  it('compiles child/descendant selectors without corrupting > or prefixing colons, and scopes loops with data-rgmx-id', () => {
    const elements: ElementNode[] = [
      {
        id: 'rgmx_card',
        name: 'block',
        parent: '0',
        children: [],
        label: 'Card',
        settings: {
          _hasLoop: true,
          _pseudo: {
            '> a': { _color: 'red' },
            '.btn': { _fontWeight: '700' },
            span: { _opacity: '0.8' },
            ':has(> img)': { _padding: { top: '0' } },
          },
        },
      },
    ];
    const styles: GlobalStylesState = {
      breakpoints: [],
      variables: [],
      palettes: [],
      globalClasses: [],
      themeStyles: {},
      fonts: [],
    };

    const css = compilePreviewStylesheet(elements, styles);
    expect(css).toContain('[data-rgmx-id="rgmx_card"] > a {');
    expect(css).toContain('[data-rgmx-id="rgmx_card"] .btn {');
    expect(css).toContain('[data-rgmx-id="rgmx_card"] span {');
    expect(css).toContain('[data-rgmx-id="rgmx_card"]:has(> img) {');
    expect(css).not.toContain(':.btn');
    expect(css).not.toContain(':span');
  });

  it('strips nested, mixed-case, spaced, and unclosed </style> bypass payloads in _cssCustom', () => {
    const payloads = [
      '</style</style>>',
      '</st</style>yle>',
      '< / StYlE   >',
      'color: red; </style',
      '%root% { color: #0f0; } </st</STYLE >yle><script>alert(1)</script>',
    ];

    for (const payload of payloads) {
      const elements: ElementNode[] = [
        {
          id: 'rgmx_sec01',
          name: 'block',
          parent: '0',
          children: [],
          label: 'Sec',
          settings: { _cssCustom: payload },
        },
      ];
      const styles: GlobalStylesState = {
        breakpoints: [],
        variables: [],
        palettes: [],
        globalClasses: [],
        themeStyles: {},
        fonts: [],
      };
      const css = compilePreviewStylesheet(elements, styles);
      expect(css.toLowerCase()).not.toContain('</style');
      expect(css.toLowerCase()).not.toMatch(/<\s*\/\s*style/);
    }
  });
});
