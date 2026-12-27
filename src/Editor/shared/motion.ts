export interface ScrollTriggerConfig {
  trigger: string;
  start: string;
  end: string;
  scrub: boolean | number;
  pin: boolean;
  markers: boolean;
  pinSpacing?: boolean;
  toggleActions?: string;
  once?: boolean;
}

export interface GsapAnimProps {
  opacity?: number;
  x?: number;
  y?: number;
  scale?: number;
  rotation?: number;
  skewX?: number;
  skewY?: number;
  transformOrigin?: string;
  backgroundColor?: string;
  color?: string;
  borderRadius?: string;
  blur?: number;
  clipPath?: string;
}

export interface GsapTweenConfig extends GsapAnimProps {
  id: string;
  targetId: string;
  selector?: string;
  method: 'from' | 'to' | 'fromTo' | 'set';
  duration: number;
  delay: number;
  position?: string;
  ease: string;
  stagger: number;
  staggerFrom?: 'start' | 'center' | 'edges' | 'random';
  splitText?: 'none' | 'chars' | 'words' | 'lines';
  repeat?: number;
  yoyo?: boolean;
  fromVars?: GsapAnimProps;
}

export type MotionTriggerType = 'load' | 'scroll' | 'click' | 'hover';
export type MotionMatchMedia = 'all' | 'desktop' | 'tablet' | 'mobile';

export interface MotionTimeline {
  id: string;
  name: string;
  enabled?: boolean;
  trigger: MotionTriggerType;
  triggerSelector?: string;
  matchMedia?: MotionMatchMedia;
  respectReducedMotion?: boolean;
  repeat?: number;
  yoyo?: boolean;
  scrollTrigger: ScrollTriggerConfig | null;
  tweens: GsapTweenConfig[];
}

export const GSAP_EASINGS: Array<{ value: string; label: string; path: string }> = [
  { value: 'none', label: 'Linear (none)', path: 'M2 22 L22 2' },
  { value: 'power1.out', label: 'Power1 Out', path: 'M2 22 Q6 4 22 2' },
  { value: 'power2.out', label: 'Power2 Out', path: 'M2 22 C5 6 10 2 22 2' },
  { value: 'power3.out', label: 'Power3 Out', path: 'M2 22 C4 3 8 2 22 2' },
  { value: 'power4.out', label: 'Power4 Out', path: 'M2 22 C3 2 6 2 22 2' },
  { value: 'power2.inOut', label: 'Power2 InOut', path: 'M2 22 C11 22 13 2 22 2' },
  { value: 'expo.out', label: 'Expo Out', path: 'M2 22 C3 1 5 2 22 2' },
  { value: 'circ.out', label: 'Circ Out', path: 'M2 22 A20 20 0 0 1 22 2' },
  { value: 'back.out(1.7)', label: 'Back Out', path: 'M2 22 C6 0 14 -2 22 2' },
  { value: 'elastic.out(1, 0.3)', label: 'Elastic Out', path: 'M2 22 C5 0 8 7 12 1 C15 4 18 1 22 2' },
  { value: 'bounce.out', label: 'Bounce Out', path: 'M2 22 Q8 2 12 2 Q15 9 17 2 Q20 5 22 2' },
];

export function computeTimelineDuration(timeline: MotionTimeline): number {
  let maxEnd = 0;
  for (const tween of timeline.tweens) {
    const start = Math.max(0, tween.delay);
    const dur = tween.method === 'set' ? 0 : Math.max(0, tween.duration);
    const end = start + dur;
    if (end > maxEnd) maxEnd = end;
  }
  return Number(maxEnd.toFixed(2));
}
