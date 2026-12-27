import DOMPurify from 'dompurify';

const FORBID_TAGS = ['script', 'iframe', 'object', 'embed', 'base', 'meta', 'link', 'form'];
const FORBID_ATTR = ['srcdoc', 'formaction', 'xlink:href'];

function fallbackStrip(raw: string): string {
  return raw
    .replace(/<\s*(script|iframe|object|embed|style|foreignObject)[^>]*>[\s\S]*?(?:<\s*\/\s*\1\s*>|$)/gi, '')
    .replace(/<\s*\/?\s*(base|meta|link|form|script|iframe|object|embed|style|foreignObject)\b[^>]*>/gi, '')
    .replace(/[\s/]+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, ' ')
    .replace(/(href|src|action|formaction|xlink:href|srcdoc)\s*=\s*(?:"[^"]*(?:javascript|vbscript|data):[^"]*"|'[^']*(?:javascript|vbscript|data):[^']*'|[^\s>]*(?:javascript|vbscript|data):[^\s>]*)/gi, '');
}

/**
 * Sanitize HTML fragments before rendering in the editor via `dangerouslySetInnerHTML`.
 * Blocks scripts, event handlers, dangerous URL schemes, and embedded active content.
 */
export function sanitizeEditorHtml(html: string): string {
  if (!html) return '';
  if (typeof window === 'undefined' || typeof DOMPurify?.sanitize !== 'function') {
    return fallbackStrip(html);
  }
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true, svg: true, svgFilters: true },
    FORBID_TAGS,
    FORBID_ATTR,
    ALLOW_UNKNOWN_PROTOCOLS: false,
  });
}

/**
 * Strictly sanitize inline SVG markup before rendering in the editor canvas or preview iframes.
 */
export function sanitizeEditorSvg(svg: string): string {
  if (!svg) return '';
  if (typeof window === 'undefined' || typeof DOMPurify?.sanitize !== 'function') {
    return fallbackStrip(svg);
  }
  return DOMPurify.sanitize(svg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ['script', 'style', 'foreignObject', 'iframe', 'object', 'embed', 'animate', 'set'],
    FORBID_ATTR: ['href', 'xlink:href', 'srcdoc'],
    ALLOW_UNKNOWN_PROTOCOLS: false,
  });
}

/**
 * Loop-strip closing `</style>` sequences until a fixed point to block nested bypasses
 * such as `</st</style>yle>`.
 */
export function stripStyleCloseTags(css: string): string {
  if (!css) return '';
  let prev = '';
  let curr = css;
  while (curr !== prev) {
    prev = curr;
    curr = curr.replace(/<\s*\/\s*style\b[^>]*>?/gi, '');
  }
  return curr;
}
