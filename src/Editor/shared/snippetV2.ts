import type { ElementNode } from '@shared/element';
import type { ReusableComponent } from '@shared/component';
import type { MotionTimeline } from '@shared/motion';
import type { CssVariableItem, CustomFontItem, GlobalClassItem, GlobalStylesState } from '@shared/style';
import { extractElementSubtree, SNIPPET_FORMAT } from './snippet';

export const SNIPPET_V2_VERSION = 2;

export type SnippetKind =
  | 'section'
  | 'page'
  | 'component'
  | 'motion-pack'
  | 'hover-pack'
  | 'style-kit';

export type SnippetLicense = 'free-mit' | 'free-cc0' | 'commercial-single';

export interface RagnamokSnippetSecurity {
  containsCustomHtml: boolean;
  containsCustomCss: boolean;
  containsJs: boolean;
  containsPhp: false;
}

export interface RagnamokSnippetV2Meta {
  title: string;
  slug: string;
  description: string;
  kind: SnippetKind;
  category: string;
  tags: string[];
  license: SnippetLicense;
  minBuilderVersion: string;
}

export interface RagnamokSnippetV2 {
  format: typeof SNIPPET_FORMAT;
  version: typeof SNIPPET_V2_VERSION;
  kind: SnippetKind;
  meta: RagnamokSnippetV2Meta;
  security: RagnamokSnippetSecurity;
  elements: ElementNode[];
  components: ReusableComponent[];
  globalClasses: GlobalClassItem[];
  variables: CssVariableItem[];
  fonts: CustomFontItem[];
  timelines: MotionTimeline[];
}

export interface PreflightReport {
  phpStrippedCount: number;
  sensitiveFieldsCleared: number;
  localUrlsDetected: string[];
  externalMediaUrls: string[];
  warnings: string[];
}

const LOCAL_URL_RE = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|100\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})(:\d+)?(\/|$)/i;
const URL_SETTING_KEYS = new Set(['href', 'src', 'url', 'backgroundImage', '_backgroundImage', 'poster', 'action']);
const SENSITIVE_FORM_KEYS = new Set(['webhook_url', 'email_to']);
const PHP_OPEN_RE = /<\?(?:php|=)?/i;
const PHP_TAG_BLOCK_RE = /<\?(?:php|=)?[\s\S]*?(?:\?>|$)/gi;
const EMBEDDED_JS_RE = /<\s*script\b|\bon[a-z]+\s*=|javascript\s*:/i;

export function slugifySnippetTitle(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'ragnamok-package';
}

function collectFullTree(elementsById: Record<string, ElementNode>, rootIds: string[]): ElementNode[] {
  const out: ElementNode[] = [];
  const visited = new Set<string>();
  const walk = (id: string) => {
    const node = elementsById[id];
    if (!node || visited.has(id)) return;
    visited.add(id);
    out.push({
      ...node,
      children: [...node.children],
      settings: JSON.parse(JSON.stringify(node.settings ?? {})) as Record<string, unknown>,
    });
    for (const cid of node.children) walk(cid);
  };
  for (const rid of rootIds) walk(rid);
  return out;
}

function extractCandidateUrl(raw: string): string {
  const trimmed = raw.trim();
  const cssUrl = trimmed.match(/^url\(\s*['"]?([^'")]+)['"]?\s*\)$/i);
  return cssUrl?.[1] ? cssUrl[1].trim() : trimmed;
}

function isLocalUrl(val: string): boolean {
  return LOCAL_URL_RE.test(extractCandidateUrl(val));
}

/**
 * Strips PHP execution payloads and sensitive form endpoints, flags local/Tailscale URLs,
 * and computes transparent security metadata before exporting a library package.
 */
export function runPreflightSanitizer(elements: ElementNode[]): {
  sanitized: ElementNode[];
  security: RagnamokSnippetSecurity;
  report: PreflightReport;
} {
  let phpStrippedCount = 0;
  let sensitiveFieldsCleared = 0;
  const localUrlSet = new Set<string>();
  const mediaUrlSet = new Set<string>();

  let containsCustomHtml = false;
  let containsCustomCss = false;
  let containsJs = false;

  const sanitized: ElementNode[] = elements.map((el) => {
    const settings = JSON.parse(JSON.stringify(el.settings ?? {})) as Record<string, unknown>;

    // Always block raw PHP execution and signatures in portable library packages.
    if (
      settings.execute_php === true
      || (typeof settings.php === 'string' && settings.php.trim() !== '')
      || 'php_signature' in settings
    ) {
      delete settings.execute_php;
      delete settings.php;
      delete settings.php_signature;
      phpStrippedCount += 1;
    }

    // Remove sensitive form action destinations.
    for (const key of SENSITIVE_FORM_KEYS) {
      if (typeof settings[key] === 'string' && (settings[key] as string).trim() !== '') {
        settings[key] = '';
        sensitiveFieldsCleared += 1;
      }
    }

    // Detect custom HTML/CSS/JS flags.
    if ((el.name === 'custom-html' || el.name === 'code') && typeof settings.html === 'string' && settings.html.trim() !== '') {
      containsCustomHtml = true;
      let htmlVal = settings.html;
      if (PHP_OPEN_RE.test(htmlVal)) {
        htmlVal = htmlVal.replace(PHP_TAG_BLOCK_RE, '');
        settings.html = htmlVal;
        phpStrippedCount += 1;
      }
      if (EMBEDDED_JS_RE.test(htmlVal)) {
        containsJs = true;
      }
    }
    if (el.name === 'svg') {
      for (const svgKey of ['svg', 'html'] as const) {
        if (typeof settings[svgKey] !== 'string' || (settings[svgKey] as string).trim() === '') continue;
        let svgVal = settings[svgKey] as string;
        if (PHP_OPEN_RE.test(svgVal)) {
          svgVal = svgVal.replace(PHP_TAG_BLOCK_RE, '');
          settings[svgKey] = svgVal;
          phpStrippedCount += 1;
        }
        if (EMBEDDED_JS_RE.test(svgVal)) {
          containsJs = true;
        }
      }
    }
    if (el.name === 'rich-text') {
      for (const rtKey of ['content', 'text'] as const) {
        if (typeof settings[rtKey] !== 'string' || (settings[rtKey] as string).trim() === '') continue;
        let rtVal = settings[rtKey] as string;
        if (PHP_OPEN_RE.test(rtVal)) {
          rtVal = rtVal.replace(PHP_TAG_BLOCK_RE, '');
          settings[rtKey] = rtVal;
          phpStrippedCount += 1;
        }
        if (EMBEDDED_JS_RE.test(rtVal)) {
          containsJs = true;
        }
      }
    }
    if (
      (el.name === 'code' && typeof settings.css === 'string' && settings.css.trim() !== '')
      || (typeof settings._cssCustom === 'string' && settings._cssCustom.trim() !== '')
    ) {
      containsCustomCss = true;
    }
    if (el.name === 'code' && typeof settings.js === 'string' && settings.js.trim() !== '') {
      containsJs = true;
    }

    // Scan URL settings for local/private hosts and external media.
    for (const key of URL_SETTING_KEYS) {
      const val = settings[key];
      if (typeof val !== 'string' || !val.trim()) continue;
      const candidate = extractCandidateUrl(val);
      if (isLocalUrl(candidate)) {
        localUrlSet.add(candidate);
      } else if (key === 'src' || key === 'backgroundImage' || key === '_backgroundImage' || key === 'poster') {
        if (/^https?:\/\//i.test(candidate)) mediaUrlSet.add(candidate);
      }
    }

    return { ...el, settings };
  });

  const localUrlsDetected = Array.from(localUrlSet);
  const externalMediaUrls = Array.from(mediaUrlSet);
  const warnings: string[] = [];

  if (phpStrippedCount > 0) {
    warnings.push(`${phpStrippedCount} PHP field/block(s) stripped automatically for safety.`);
  }
  if (sensitiveFieldsCleared > 0) {
    warnings.push(`${sensitiveFieldsCleared} sensitive form field(s) (webhook_url/email_to) cleared.`);
  }
  if (localUrlsDetected.length > 0) {
    warnings.push(`${localUrlsDetected.length} local/private URL(s) detected (replace before publishing publicly).`);
  }

  return {
    sanitized,
    security: {
      containsCustomHtml,
      containsCustomCss,
      containsJs,
      containsPhp: false,
    },
    report: {
      phpStrippedCount,
      sensitiveFieldsCleared,
      localUrlsDetected,
      externalMediaUrls,
      warnings,
    },
  };
}

export function buildLibraryPackageV2(params: {
  elementsById: Record<string, ElementNode>;
  rootIds: string[];
  targetRootId: string | null;
  globalStyles: GlobalStylesState;
  timelines: MotionTimeline[];
  components: ReusableComponent[];
  meta: Omit<RagnamokSnippetV2Meta, 'slug' | 'minBuilderVersion'> & { slug?: string };
}): { pkg: RagnamokSnippetV2; report: PreflightReport } | null {
  const { elementsById, rootIds, targetRootId, globalStyles, timelines, components, meta } = params;
  const rawElements = targetRootId
    ? extractElementSubtree(elementsById, targetRootId)
    : collectFullTree(elementsById, rootIds);

  if (rawElements.length === 0) return null;

  const { sanitized, security, report } = runPreflightSanitizer(rawElements);
  const elementIds = new Set(sanitized.map((e) => e.id));

  // Collect referenced reusable components.
  const usedComponentIds = new Set<string>();
  const usedClassNames = new Set<string>();
  const usedClassIds = new Set<string>();

  for (const el of sanitized) {
    if (el.name === 'component' && typeof el.settings.component_id === 'string' && el.settings.component_id.trim() !== '') {
      usedComponentIds.add(el.settings.component_id.trim());
    }
    if (typeof el.settings._cssClasses === 'string') {
      for (const cls of el.settings._cssClasses.split(/\s+/)) {
        if (cls.trim()) usedClassNames.add(cls.trim());
      }
    }
    if (Array.isArray(el.settings._cssGlobalClasses)) {
      for (const id of el.settings._cssGlobalClasses) {
        if (typeof id === 'string') usedClassIds.add(id);
      }
    }
  }

  const bundledComponents: ReusableComponent[] = components
    .filter((c) => usedComponentIds.has(c.id))
    .map((cmp) => {
      const cmpCheck = runPreflightSanitizer(cmp.elements);
      security.containsCustomHtml ||= cmpCheck.security.containsCustomHtml;
      security.containsCustomCss ||= cmpCheck.security.containsCustomCss;
      security.containsJs ||= cmpCheck.security.containsJs;
      report.phpStrippedCount += cmpCheck.report.phpStrippedCount;
      report.sensitiveFieldsCleared += cmpCheck.report.sensitiveFieldsCleared;
      for (const u of cmpCheck.report.localUrlsDetected) {
        if (!report.localUrlsDetected.includes(u)) report.localUrlsDetected.push(u);
      }
      for (const u of cmpCheck.report.externalMediaUrls) {
        if (!report.externalMediaUrls.includes(u)) report.externalMediaUrls.push(u);
      }
      for (const w of cmpCheck.report.warnings) {
        if (!report.warnings.includes(w)) report.warnings.push(w);
      }
      return {
        ...cmp,
        elements: cmpCheck.sanitized,
      };
    });
  for (const cmp of bundledComponents) {
    for (const el of cmp.elements) {
      if (typeof el.settings._cssClasses === 'string') {
        for (const cls of el.settings._cssClasses.split(/\s+/)) {
          if (cls.trim()) usedClassNames.add(cls.trim());
        }
      }
    }
  }

  const bundledClasses = globalStyles.globalClasses.filter(
    (c) => usedClassNames.has(c.name) || usedClassIds.has(c.id),
  );
  const corpus = `${JSON.stringify(sanitized)} ${JSON.stringify(bundledComponents)} ${JSON.stringify(bundledClasses)}`;
  const bundledVars = globalStyles.variables.filter((v) => v.name && corpus.includes(v.name));
  const bundledFonts = (globalStyles.fonts ?? []).filter(
    (f) => f.source === 'google' && f.family && corpus.toLowerCase().includes(f.family.toLowerCase()),
  );

  const relatedTimelines = timelines.filter((tl) => {
    const triggerMatch = Boolean(tl.triggerSelector && Array.from(elementIds).some((id) => tl.triggerSelector?.includes(id)));
    const stMatch = Boolean(tl.scrollTrigger?.trigger && Array.from(elementIds).some((id) => tl.scrollTrigger?.trigger.includes(id)));
    const tweenMatch = Array.isArray(tl.tweens) && tl.tweens.some((tw) => {
      if (tw.targetId && elementIds.has(tw.targetId)) return true;
      return Boolean(tw.selector && Array.from(elementIds).some((id) => tw.selector?.includes(id)));
    });
    return triggerMatch || stMatch || tweenMatch;
  });

  const slug = meta.slug?.trim() ? slugifySnippetTitle(meta.slug) : slugifySnippetTitle(meta.title);

  return {
    pkg: {
      format: SNIPPET_FORMAT,
      version: SNIPPET_V2_VERSION,
      kind: meta.kind,
      meta: {
        title: meta.title.trim() || 'Untitled Package',
        slug,
        description: meta.description.trim(),
        kind: meta.kind,
        category: meta.category.trim() || 'general',
        tags: meta.tags.map((t) => t.trim().toLowerCase()).filter(Boolean),
        license: meta.license,
        minBuilderVersion: '0.1.0',
      },
      security,
      elements: sanitized,
      components: JSON.parse(JSON.stringify(bundledComponents)) as ReusableComponent[],
      globalClasses: JSON.parse(JSON.stringify(bundledClasses)) as GlobalClassItem[],
      variables: JSON.parse(JSON.stringify(bundledVars)) as CssVariableItem[],
      fonts: JSON.parse(JSON.stringify(bundledFonts)) as CustomFontItem[],
      timelines: JSON.parse(JSON.stringify(relatedTimelines)) as MotionTimeline[],
    },
    report,
  };
}

export function downloadSnippetFile(pkg: RagnamokSnippetV2): void {
  const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${pkg.meta.slug}.ragnamok.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
