import type { ElementNode } from './element';
import type { GlobalStylesState } from './style';

const SIMPLE_CSS_MAP: Record<string, string> = {
  _display: 'display',
  _direction: 'flex-direction',
  _flexWrap: 'flex-wrap',
  _justifyContent: 'justify-content',
  _alignItems: 'align-items',
  _justifyItems: 'justify-items',
  _alignSelf: 'align-self',
  _alignContent: 'align-content',
  _gap: 'gap',
  _rowGap: 'row-gap',
  _columnGap: 'column-gap',
  _gridTemplateColumns: 'grid-template-columns',
  _gridTemplateRows: 'grid-template-rows',
  _gridAutoFlow: 'grid-auto-flow',
  _gridColumn: 'grid-column',
  _gridRow: 'grid-row',
  _width: 'width',
  _minWidth: 'min-width',
  _maxWidth: 'max-width',
  _height: 'height',
  _minHeight: 'min-height',
  _maxHeight: 'max-height',
  _position: 'position',
  _top: 'top',
  _right: 'right',
  _bottom: 'bottom',
  _left: 'left',
  _zIndex: 'z-index',
  _overflow: 'overflow',
  _opacity: 'opacity',
  _color: 'color',
  _fontFamily: 'font-family',
  _fontSize: 'font-size',
  _fontWeight: 'font-weight',
  _lineHeight: 'line-height',
  _letterSpacing: 'letter-spacing',
  _textAlign: 'text-align',
  _textTransform: 'text-transform',
  _textDecoration: 'text-decoration',
  _backgroundColor: 'background-color',
  _backgroundImage: 'background-image',
  _backgroundSize: 'background-size',
  _backgroundPosition: 'background-position',
  _backgroundRepeat: 'background-repeat',
  _border: 'border',
  _borderStyle: 'border-style',
  _borderColor: 'border-color',
  _borderRadius: 'border-radius',
  _boxShadow: 'box-shadow',
  _transform: 'transform',
  _filter: 'filter',
  _backdropFilter: 'backdrop-filter',
  _mixBlendMode: 'mix-blend-mode',
  _transition: 'transition',
  _cursor: 'cursor',
  _content: 'content',
};

const THEME_STYLE_SELECTORS: Record<string, string> = {
  body: '.rgmx-ed-canvas',
  headings: '.rgmx-ed-canvas .rgmx-el-heading',
  links: '.rgmx-ed-canvas a',
  container: '.rgmx-ed-canvas .rgmx-el-container',
  section: '.rgmx-ed-canvas .rgmx-el-section',
  button: '.rgmx-ed-canvas .rgmx-el-button',
};

function buildSpacing(settings: Record<string, unknown>, key: string, prop: string): string[] {
  const box = settings[key];
  if (!box || typeof box !== 'object') return [];
  const rec = box as Record<string, unknown>;
  const out: string[] = [];
  for (const side of ['top', 'right', 'bottom', 'left'] as const) {
    const val = rec[side];
    if (typeof val === 'string' && val.trim() !== '') {
      out.push(`${prop}-${side}: ${val.trim()};`);
    }
  }
  return out;
}

function sanitizeCss(css: string): string {
  return css.replace(/<\/\s*style\b[^>]*>/gi, '');
}

function buildBorderBox(settings: Record<string, unknown>): string[] {
  const out: string[] = [];
  const bw = settings._borderWidth;
  if (bw && typeof bw === 'object') {
    const rec = bw as Record<string, unknown>;
    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      const val = rec[side];
      if (typeof val === 'string' && val.trim() !== '') {
        out.push(`border-${side}-width: ${val.trim()};`);
      }
    }
  }
  const br = settings._borderRadiusBox;
  if (br && typeof br === 'object') {
    const rec = br as Record<string, unknown>;
    const corners: Array<[string, string]> = [
      ['top', 'border-top-left-radius'],
      ['right', 'border-top-right-radius'],
      ['bottom', 'border-bottom-right-radius'],
      ['left', 'border-bottom-left-radius'],
    ];
    for (const [key, prop] of corners) {
      const val = rec[key];
      if (typeof val === 'string' && val.trim() !== '') {
        out.push(`${prop}: ${val.trim()};`);
      }
    }
  }
  return out;
}

function sanitizePseudoSuffix(state: string): string {
  return state.trim().replace(/[{};<]/g, '');
}

export function compileRule(selector: string, settings: Record<string, unknown>): string {
  const decls: string[] = [];
  const overlay = typeof settings._backgroundOverlay === 'string' ? settings._backgroundOverlay.trim() : '';
  const bgImg = typeof settings._backgroundImage === 'string' ? settings._backgroundImage.trim() : '';

  for (const [key, prop] of Object.entries(SIMPLE_CSS_MAP)) {
    if (key === '_backgroundImage' && overlay !== '' && bgImg !== '') {
      decls.push(`background-image: linear-gradient(${overlay}, ${overlay}), ${bgImg};`);
      continue;
    }
    const val = settings[key];
    if (typeof val === 'string' && val.trim() !== '') {
      decls.push(`${prop}: ${val.trim()};`);
    }
  }
  if (overlay !== '' && bgImg === '') {
    decls.push(`background-image: linear-gradient(${overlay}, ${overlay});`);
  }
  decls.push(...buildSpacing(settings, '_padding', 'padding'));
  decls.push(...buildSpacing(settings, '_margin', 'margin'));
  decls.push(...buildBorderBox(settings));

  let topLevelCustom = '';
  if (typeof settings._cssCustom === 'string' && settings._cssCustom.trim() !== '') {
    const raw = sanitizeCss(settings._cssCustom.trim());
    if (raw.includes('%root%') || raw.includes('{')) {
      topLevelCustom = raw.replaceAll('%root%', selector);
    } else {
      decls.push(raw);
    }
  }

  const chunks: string[] = [];
  if (decls.length > 0) {
    chunks.push(`${selector} {\n  ${decls.join('\n  ')}\n}`);
  }
  if (topLevelCustom !== '') {
    chunks.push(topLevelCustom);
  }
  return chunks.join('\n');
}

function compileResponsiveRule(
  selector: string,
  settings: Record<string, unknown>,
  globalStyles: GlobalStylesState,
): string {
  const chunks: string[] = [];
  const base = compileRule(selector, settings);
  if (base) chunks.push(base);

  const pseudo = settings._pseudo as Record<string, Record<string, unknown>> | undefined;
  if (pseudo && typeof pseudo === 'object') {
    for (const [state, stateSettings] of Object.entries(pseudo)) {
      if (!stateSettings || typeof stateSettings !== 'object') continue;
      const suffix = sanitizePseudoSuffix(state);
      if (suffix === '') continue;
      const sep = suffix.startsWith(':') || suffix.startsWith('[') ? '' : ' ';
      const rule = compileRule(`${selector}${sep}${suffix}`, stateSettings);
      if (rule) chunks.push(rule);
    }
  }

  const bpMap = settings._breakpoints as Record<string, Record<string, unknown>> | undefined;
  if (bpMap && typeof bpMap === 'object') {
    for (const bp of globalStyles.breakpoints) {
      if (bp.isBase) continue;
      const bpSettings = bpMap[bp.key];
      if (!bpSettings || typeof bpSettings !== 'object') continue;
      const bpChunks: string[] = [];
      const bpRule = compileRule(selector, bpSettings);
      if (bpRule) bpChunks.push(bpRule);
      const bpPseudo = bpSettings._pseudo as Record<string, Record<string, unknown>> | undefined;
      if (bpPseudo && typeof bpPseudo === 'object') {
        for (const [state, stateSettings] of Object.entries(bpPseudo)) {
          if (!stateSettings || typeof stateSettings !== 'object') continue;
          const suffix = sanitizePseudoSuffix(state);
          if (suffix === '') continue;
          const sep = suffix.startsWith(':') || suffix.startsWith('[') ? '' : ' ';
          const pRule = compileRule(`${selector}${sep}${suffix}`, stateSettings);
          if (pRule) bpChunks.push(pRule);
        }
      }
      if (bpChunks.length > 0) {
        chunks.push(`@media (max-width: ${bp.width}px) {\n${bpChunks.join('\n')}\n}`);
      }
    }
  }

  return chunks.join('\n');
}

export function compilePreviewStylesheet(elements: ElementNode[], globalStyles: GlobalStylesState): string {
  const parts: string[] = [];

  if (globalStyles.variables.length > 0) {
    const varLines = globalStyles.variables
      .filter((v) => v.name && v.value)
      .map((v) => `  ${v.name}: ${v.value};`);
    if (varLines.length > 0) {
      parts.push(`:root {\n${varLines.join('\n')}\n}`);
    }
  }

  for (const [group, settings] of Object.entries(globalStyles.themeStyles ?? {})) {
    const selector = THEME_STYLE_SELECTORS[group];
    if (!selector || !settings) continue;
    const rule = compileRule(selector, settings);
    if (rule) parts.push(rule);
  }

  for (const cls of globalStyles.globalClasses) {
    const rule = compileResponsiveRule(`.${cls.name}`, cls.settings, globalStyles);
    if (rule) parts.push(rule);
  }

  for (const el of elements) {
    const cssId = typeof el.settings._cssId === 'string' ? el.settings._cssId.trim() : '';
    const useDataId = cssId !== '' || Boolean(el.settings._useDataIdSelector) || Boolean(el.settings._hasLoop);
    const selector = useDataId ? `[data-rgmx-id="${el.id}"]` : `#${el.id}`;
    const rule = compileResponsiveRule(selector, el.settings, globalStyles);
    if (rule) parts.push(rule);
  }

  return parts.join('\n\n');
}
