import { compileRule } from './cssCompiler';
import type { ElementNode } from './element';
import type { GlobalStylesState } from './style';
import type { PseudoState } from './styleTarget';

export interface HoverEffectPreset {
  id: string;
  label: string;
  hint: string;
  patch: Record<string, unknown>;
  recommendedTransition: string;
}

export interface TransitionPreset {
  id: string;
  label: string;
  value: string;
}

export const TRANSITION_PRESETS: TransitionPreset[] = [
  { id: 'snappy', label: 'Snappy', value: 'all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)' },
  { id: 'smooth', label: 'Smooth', value: 'all 0.35s cubic-bezier(0.22, 1, 0.36, 1)' },
  { id: 'bouncy', label: 'Bouncy', value: 'all 0.42s cubic-bezier(0.34, 1.56, 0.64, 1)' },
  { id: 'gentle', label: 'Gentle', value: 'all 0.55s cubic-bezier(0.16, 1, 0.3, 1)' },
  { id: 'instant', label: 'Instant', value: 'all 0.1s ease-out' },
];

export const HOVER_EFFECT_PRESETS: HoverEffectPreset[] = [
  {
    id: 'lift',
    label: 'Lift Up',
    hint: 'translateY(-4px)',
    patch: { _transform: 'translateY(-4px)', _boxShadow: '0 14px 32px rgba(0, 0, 0, 0.26)' },
    recommendedTransition: 'all 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
  },
  {
    id: 'scale',
    label: 'Scale Pop',
    hint: 'scale(1.04)',
    patch: { _transform: 'scale(1.04)' },
    recommendedTransition: 'all 0.32s cubic-bezier(0.34, 1.56, 0.64, 1)',
  },
  {
    id: 'glow',
    label: 'Neon Glow',
    hint: 'box-shadow glow',
    patch: { _boxShadow: '0 0 0 1px #39ff66, 0 0 24px rgba(57, 255, 102, 0.42)', _borderColor: '#39ff66' },
    recommendedTransition: 'all 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)',
  },
  {
    id: 'press',
    label: 'Press Sink',
    hint: 'scale(0.96)',
    patch: { _transform: 'translateY(1px) scale(0.96)', _opacity: '0.92' },
    recommendedTransition: 'all 0.18s cubic-bezier(0.2, 0.8, 0.2, 1)',
  },
  {
    id: 'slide-right',
    label: 'Slide Right',
    hint: 'translateX(6px)',
    patch: { _transform: 'translateX(6px)' },
    recommendedTransition: 'all 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
  },
  {
    id: 'invert',
    label: 'Brighten',
    hint: 'brightness(1.12)',
    patch: { _filter: 'brightness(1.12)', _transform: 'translateY(-1px)' },
    recommendedTransition: 'all 0.22s ease',
  },
  {
    id: 'tilt',
    label: 'Subtle Tilt',
    hint: 'rotate(-1.5deg)',
    patch: { _transform: 'translateY(-3px) rotate(-1.5deg) scale(1.02)' },
    recommendedTransition: 'all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
  },
  {
    id: 'soft-dim',
    label: 'Soft Fade',
    hint: 'opacity 0.78',
    patch: { _opacity: '0.78' },
    recommendedTransition: 'all 0.2s ease',
  },
];

/**
 * Compile forced pseudo-state rules onto a root element selector so Hover/Active/Focus
 * render live side-by-side inside the State Studio without pointer interaction.
 */
export function buildForcedStateCss(
  element: ElementNode,
  globalStyles: GlobalStylesState,
  forcedPseudo: PseudoState,
  activeBreakpoint: string,
  isBaseBp: boolean,
): string {
  if (!forcedPseudo) return '';
  const selector = `[data-rgmx-id="${element.id}"]`;
  const parts: string[] = [];

  const extractStateSettings = (settings: Record<string, unknown>): Record<string, unknown> | null => {
    const basePseudo = (settings._pseudo as Record<string, Record<string, unknown>> | undefined)?.[forcedPseudo];
    const bpPseudo = !isBaseBp
      ? ((settings._breakpoints as Record<string, Record<string, unknown>> | undefined)?.[activeBreakpoint]?._pseudo as Record<string, Record<string, unknown>> | undefined)?.[forcedPseudo]
      : undefined;
    if (!basePseudo && !bpPseudo) return null;
    return { ...(basePseudo ?? {}), ...(bpPseudo ?? {}) };
  };

  // Class states first (lower specificity, matching cascade)
  const classNames = typeof element.settings._cssClasses === 'string'
    ? element.settings._cssClasses.split(/\s+/).filter(Boolean)
    : [];
  const globalClassIds = Array.isArray(element.settings._cssGlobalClasses)
    ? (element.settings._cssGlobalClasses as string[])
    : [];
  for (const cls of globalStyles.globalClasses) {
    if (!classNames.includes(cls.name) && !globalClassIds.includes(cls.id)) continue;
    const stateSettings = extractStateSettings(cls.settings);
    if (!stateSettings) continue;
    const rule = compileRule(selector, stateSettings);
    if (rule) parts.push(rule);
  }

  // Element ID state overrides class state
  const elState = extractStateSettings(element.settings);
  if (elState) {
    const rule = compileRule(selector, elState);
    if (rule) parts.push(rule);
  }

  return parts.join('\n');
}
