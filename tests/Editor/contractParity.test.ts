import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT, relPath), 'utf8');
}

function extractPhpSimpleMap(source: string): Record<string, string> {
  const blockMatch = source.match(/private\s+const\s+SIMPLE_MAP\s*=\s*\[([\s\S]*?)\];/);
  if (!blockMatch?.[1]) {
    throw new Error('Could not locate SIMPLE_MAP in CssRuleBuilder.php');
  }
  const map: Record<string, string> = {};
  for (const match of blockMatch[1].matchAll(/'(_[a-zA-Z0-9]+)'\s*=>\s*'([a-z-]+)'/g)) {
    const [, key, prop] = match;
    if (key && prop) map[key] = prop;
  }
  return map;
}

function extractTsSimpleCssMap(source: string): Record<string, string> {
  const blockMatch = source.match(/const\s+SIMPLE_CSS_MAP\s*:\s*Record<string,\s*string>\s*=\s*\{([\s\S]*?)\};/);
  if (!blockMatch?.[1]) {
    throw new Error('Could not locate SIMPLE_CSS_MAP in cssCompiler.ts');
  }
  const map: Record<string, string> = {};
  for (const match of blockMatch[1].matchAll(/(_[a-zA-Z0-9]+)\s*:\s*'([a-z-]+)'/g)) {
    const [, key, prop] = match;
    if (key && prop) map[key] = prop;
  }
  return map;
}

function extractPhpTimelineKeys(source: string): string[] {
  const blockMatch = source.match(/\$safe\[\]\s*=\s*\[([\s\S]*?)\];/);
  if (!blockMatch?.[1]) {
    throw new Error('Could not locate $safe[] payload in GsapConfigSerializer.php');
  }
  return Array.from(blockMatch[1].matchAll(/^\s*'([a-zA-Z0-9_]+)'\s*=>/gm))
    .map((m) => m[1])
    .filter((k): k is string => Boolean(k))
    .sort();
}

function extractTsInterfaceKeys(source: string, interfaceName: string): string[] {
  const pattern = new RegExp(`export\\s+interface\\s+${interfaceName}\\s*\\{([\\s\\S]*?)\\n\\}`);
  const blockMatch = source.match(pattern);
  if (!blockMatch?.[1]) {
    throw new Error(`Could not locate interface ${interfaceName} in motion.ts`);
  }
  return Array.from(blockMatch[1].matchAll(/^\s*([a-zA-Z0-9_]+)\??\s*:/gm))
    .map((m) => m[1])
    .filter((k): k is string => Boolean(k))
    .sort();
}

describe('PHP <-> TypeScript contract parity', () => {
  it('keeps CssRuleBuilder::SIMPLE_MAP identical to SIMPLE_CSS_MAP in cssCompiler.ts', () => {
    const phpMap = extractPhpSimpleMap(readRepoFile('src/Php/Styling/CssRuleBuilder.php'));
    const tsMap = extractTsSimpleCssMap(readRepoFile('src/Editor/shared/cssCompiler.ts'));

    expect(Object.keys(phpMap).length).toBeGreaterThan(40);
    expect(tsMap).toEqual(phpMap);
  });

  it('keeps GsapConfigSerializer payload keys aligned with MotionTimeline and gsap-runtime.ts', () => {
    const phpKeys = extractPhpTimelineKeys(readRepoFile('src/Php/Motion/GsapConfigSerializer.php'));
    const tsKeys = extractTsInterfaceKeys(readRepoFile('src/Editor/shared/motion.ts'), 'MotionTimeline');
    const runtimeSource = readRepoFile('src/Frontend/gsap-runtime.ts');

    expect(phpKeys).toEqual(tsKeys);
    expect(runtimeSource).toContain('__RGMX_TIMELINES__');
    expect(runtimeSource).toContain('buildGsapTimeline');
    expect(runtimeSource).toContain('MotionTimeline');
  });
});
