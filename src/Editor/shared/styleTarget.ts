export type PseudoState = '' | ':hover' | ':focus' | ':active' | '::before' | '::after' | (string & {});

const FUNCTIONAL_PSEUDO_RE = /^(has|is|not|where|nth-child|nth-of-type|nth-last-child|nth-last-of-type|lang|dir)\(/i;

export function sanitizePseudoSelector(raw: string): string {
  const cleaned = raw.trim().replace(/[{};<]/g, '');
  if (cleaned === '') return '';
  if (FUNCTIONAL_PSEUDO_RE.test(cleaned)) {
    return `:${cleaned}`;
  }
  if (
    cleaned.startsWith(':')
    || cleaned.startsWith('>')
    || cleaned.startsWith('+')
    || cleaned.startsWith('~')
    || cleaned.startsWith('[')
    || cleaned.startsWith('.')
    || cleaned.startsWith('#')
    || cleaned.includes(' ')
  ) {
    return cleaned;
  }
  // Plain HTML tag names (e.g. "span", "a", "img") are descendant selectors, not pseudo-classes.
  if (/^[a-z][a-z0-9-]*$/i.test(cleaned) && !KNOWN_PSEUDO_NAMES.has(cleaned.toLowerCase())) {
    return cleaned;
  }
  return `:${cleaned}`;
}

const KNOWN_PSEUDO_NAMES = new Set([
  'hover', 'focus', 'focus-visible', 'focus-within', 'active', 'visited', 'checked',
  'disabled', 'enabled', 'required', 'valid', 'invalid', 'placeholder-shown', 'first-child',
  'last-child', 'only-child', 'empty', 'target', 'before', 'after', 'placeholder', 'selection',
]);

export type ActiveScopeKind = 'id' | 'class' | 'state';

export function readScopedValue(
  baseSettings: Record<string, unknown>,
  key: string,
  activeBreakpoint: string,
  isBaseBreakpoint: boolean,
  activePseudo: PseudoState,
): unknown {
  if (!isBaseBreakpoint) {
    const bpMap = baseSettings._breakpoints as Record<string, Record<string, unknown>> | undefined;
    const bpBucket = bpMap?.[activeBreakpoint];
    if (!bpBucket) return undefined;
    if (activePseudo !== '') {
      const bpPseudo = bpBucket._pseudo as Record<string, Record<string, unknown>> | undefined;
      return bpPseudo?.[activePseudo]?.[key];
    }
    return bpBucket[key];
  }
  if (activePseudo !== '') {
    const pseudoMap = baseSettings._pseudo as Record<string, Record<string, unknown>> | undefined;
    return pseudoMap?.[activePseudo]?.[key];
  }
  return baseSettings[key];
}

export function readInheritedValue(
  baseSettings: Record<string, unknown>,
  key: string,
  activeBreakpoint: string,
  isBaseBreakpoint: boolean,
  activePseudo: PseudoState,
  appliedClassSettings: Record<string, unknown>[] = [],
): unknown {
  const direct = readScopedValue(baseSettings, key, activeBreakpoint, isBaseBreakpoint, activePseudo);
  if (hasValue(direct)) return direct;

  if (!isBaseBreakpoint && activePseudo !== '') {
    const basePseudo = readScopedValue(baseSettings, key, activeBreakpoint, true, activePseudo);
    if (hasValue(basePseudo)) return basePseudo;
    const bpBase = readScopedValue(baseSettings, key, activeBreakpoint, false, '');
    if (hasValue(bpBase)) return bpBase;
  }
  if (!isBaseBreakpoint || activePseudo !== '') {
    if (hasValue(baseSettings[key])) return baseSettings[key];
  }

  for (let i = appliedClassSettings.length - 1; i >= 0; i -= 1) {
    const cls = appliedClassSettings[i];
    if (!cls) continue;
    const clsVal = readScopedValue(cls, key, activeBreakpoint, isBaseBreakpoint, activePseudo);
    if (hasValue(clsVal)) return clsVal;
    const clsBase = cls[key];
    if (hasValue(clsBase)) return clsBase;
  }
  return undefined;
}

export function patchScopedSettings(
  baseSettings: Record<string, unknown>,
  patch: Record<string, unknown>,
  activeBreakpoint: string,
  isBaseBreakpoint: boolean,
  activePseudo: PseudoState,
): Record<string, unknown> {
  const next = { ...baseSettings };
  if (!isBaseBreakpoint) {
    const bpMap = { ...((next._breakpoints as Record<string, Record<string, unknown>> | undefined) ?? {}) };
    const bpBucket = { ...(bpMap[activeBreakpoint] ?? {}) };
    if (activePseudo !== '') {
      const bpPseudo = { ...((bpBucket._pseudo as Record<string, Record<string, unknown>> | undefined) ?? {}) };
      bpPseudo[activePseudo] = { ...(bpPseudo[activePseudo] ?? {}), ...patch };
      bpBucket._pseudo = bpPseudo;
    } else {
      Object.assign(bpBucket, patch);
    }
    bpMap[activeBreakpoint] = bpBucket;
    next._breakpoints = bpMap;
    return next;
  }
  if (activePseudo !== '') {
    const pseudoMap = { ...((next._pseudo as Record<string, Record<string, unknown>> | undefined) ?? {}) };
    pseudoMap[activePseudo] = { ...(pseudoMap[activePseudo] ?? {}), ...patch };
    next._pseudo = pseudoMap;
    return next;
  }
  return { ...next, ...patch };
}

export function deleteScopedKey(
  baseSettings: Record<string, unknown>,
  key: string,
  activeBreakpoint: string,
  isBaseBreakpoint: boolean,
  activePseudo: PseudoState,
): Record<string, unknown> {
  const next = { ...baseSettings };
  if (!isBaseBreakpoint) {
    const bpMap = { ...((next._breakpoints as Record<string, Record<string, unknown>> | undefined) ?? {}) };
    if (bpMap[activeBreakpoint]) {
      const bpBucket = { ...bpMap[activeBreakpoint] };
      if (activePseudo !== '') {
        const bpPseudo = { ...((bpBucket._pseudo as Record<string, Record<string, unknown>> | undefined) ?? {}) };
        if (bpPseudo[activePseudo]) {
          const inner = { ...bpPseudo[activePseudo] };
          delete inner[key];
          bpPseudo[activePseudo] = inner;
          bpBucket._pseudo = bpPseudo;
        }
      } else {
        delete bpBucket[key];
      }
      bpMap[activeBreakpoint] = bpBucket;
      next._breakpoints = bpMap;
    }
    return next;
  }
  if (activePseudo !== '') {
    const pseudoMap = { ...((next._pseudo as Record<string, Record<string, unknown>> | undefined) ?? {}) };
    if (pseudoMap[activePseudo]) {
      const inner = { ...pseudoMap[activePseudo] };
      delete inner[key];
      pseudoMap[activePseudo] = inner;
      next._pseudo = pseudoMap;
    }
    return next;
  }
  delete next[key];
  return next;
}

export function hasValue(val: unknown): boolean {
  if (val === undefined || val === null || val === '') return false;
  if (typeof val === 'object') {
    return Object.values(val as Record<string, unknown>).some((v) => v !== undefined && v !== null && v !== '');
  }
  return true;
}
