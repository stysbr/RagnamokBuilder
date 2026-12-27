import type { GsapTweenConfig, MotionTriggerType, ScrollTriggerConfig } from './motion';

export type PresetCategory = 'entrance' | 'text' | 'scroll' | 'reveal' | 'loop' | 'interactive' | 'exit';

export interface GsapMotionPreset {
  id: string;
  label: string;
  category: PresetCategory;
  badge: string;
  trigger: MotionTriggerType;
  repeat?: number;
  yoyo?: boolean;
  scrollTrigger?: Partial<ScrollTriggerConfig>;
  tween: Partial<GsapTweenConfig>;
}

export const PRESET_CATEGORIES: Array<{ id: PresetCategory; label: string }> = [
  { id: 'entrance', label: 'Entrance' },
  { id: 'text', label: 'Text' },
  { id: 'scroll', label: 'Scroll' },
  { id: 'reveal', label: 'Reveal' },
  { id: 'loop', label: 'Loop' },
  { id: 'interactive', label: 'Hover / Click' },
  { id: 'exit', label: 'Exit' },
];

export const GSAP_MOTION_PRESETS: GsapMotionPreset[] = [
  // Entrance (16)
  { id: 'fade-up', label: 'Fade Up', category: 'entrance', badge: 'scroll', trigger: 'scroll', tween: { method: 'from', opacity: 0, y: 32, duration: 0.7, ease: 'power2.out' } },
  { id: 'fade-down', label: 'Fade Down', category: 'entrance', badge: 'scroll', trigger: 'scroll', tween: { method: 'from', opacity: 0, y: -32, duration: 0.7, ease: 'power2.out' } },
  { id: 'fade-in', label: 'Fade In', category: 'entrance', badge: 'load', trigger: 'load', tween: { method: 'from', opacity: 0, duration: 0.65, ease: 'power1.out' } },
  { id: 'slide-left', label: 'Slide Left', category: 'entrance', badge: 'scroll', trigger: 'scroll', tween: { method: 'from', opacity: 0, x: 48, duration: 0.7, ease: 'power3.out' } },
  { id: 'slide-right', label: 'Slide Right', category: 'entrance', badge: 'scroll', trigger: 'scroll', tween: { method: 'from', opacity: 0, x: -48, duration: 0.7, ease: 'power3.out' } },
  { id: 'slide-diagonal', label: 'Diagonal Rise', category: 'entrance', badge: 'scroll', trigger: 'scroll', tween: { method: 'from', opacity: 0, x: -36, y: 36, duration: 0.75, ease: 'power3.out' } },
  { id: 'scale-in', label: 'Scale In', category: 'entrance', badge: 'scroll', trigger: 'scroll', tween: { method: 'from', opacity: 0, scale: 0.86, duration: 0.65, ease: 'back.out(1.7)' } },
  { id: 'zoom-out-in', label: 'Zoom Settle', category: 'entrance', badge: 'scale', trigger: 'scroll', tween: { method: 'from', opacity: 0, scale: 1.18, duration: 0.8, ease: 'expo.out' } },
  { id: 'pop-bounce', label: 'Pop Bounce', category: 'entrance', badge: 'elastic', trigger: 'scroll', tween: { method: 'from', opacity: 0, scale: 0.6, duration: 0.9, ease: 'elastic.out(1, 0.3)' } },
  { id: 'drop-bounce', label: 'Drop Bounce', category: 'entrance', badge: 'bounce', trigger: 'scroll', tween: { method: 'from', opacity: 0, y: -72, duration: 0.95, ease: 'bounce.out' } },
  { id: 'tilt-in', label: 'Tilt In', category: 'entrance', badge: 'rotate', trigger: 'scroll', tween: { method: 'from', opacity: 0, y: 24, rotation: -6, duration: 0.75, ease: 'power3.out' } },
  { id: 'swing-in', label: 'Swing In', category: 'entrance', badge: 'origin', trigger: 'scroll', tween: { method: 'from', opacity: 0, rotation: -12, transformOrigin: 'top center', duration: 0.95, ease: 'elastic.out(1, 0.45)' } },
  { id: 'skew-rise', label: 'Skew Rise', category: 'entrance', badge: 'skew', trigger: 'scroll', tween: { method: 'from', opacity: 0, y: 36, skewY: 5, duration: 0.75, ease: 'expo.out' } },
  { id: 'skew-left', label: 'Skew Slide', category: 'entrance', badge: 'skew', trigger: 'scroll', tween: { method: 'from', opacity: 0, x: 56, skewX: -8, duration: 0.75, ease: 'power4.out' } },
  { id: 'blur-reveal', label: 'Blur Reveal', category: 'entrance', badge: 'blur', trigger: 'scroll', tween: { method: 'from', opacity: 0, y: 20, blur: 12, duration: 0.8, ease: 'power2.out' } },
  { id: 'blur-zoom', label: 'Blur Zoom', category: 'entrance', badge: 'blur', trigger: 'scroll', tween: { method: 'from', opacity: 0, scale: 0.9, blur: 14, duration: 0.85, ease: 'expo.out' } },

  // Text / SplitText (10)
  { id: 'split-words', label: 'Words Rise', category: 'text', badge: 'words', trigger: 'scroll', tween: { method: 'from', opacity: 0, y: 26, splitText: 'words', stagger: 0.06, duration: 0.65, ease: 'power3.out' } },
  { id: 'split-words-slide', label: 'Words Slide', category: 'text', badge: 'words', trigger: 'scroll', tween: { method: 'from', opacity: 0, x: -24, splitText: 'words', stagger: 0.055, duration: 0.6, ease: 'power3.out' } },
  { id: 'split-words-pop', label: 'Words Pop', category: 'text', badge: 'words', trigger: 'scroll', tween: { method: 'from', opacity: 0, scale: 0.7, splitText: 'words', stagger: 0.07, duration: 0.6, ease: 'back.out(1.7)' } },
  { id: 'split-chars-wave', label: 'Chars Wave', category: 'text', badge: 'chars', trigger: 'scroll', tween: { method: 'from', opacity: 0, y: 24, splitText: 'chars', stagger: 0.025, duration: 0.55, ease: 'back.out(1.7)' } },
  { id: 'split-chars-blur', label: 'Chars Blur', category: 'text', badge: 'chars', trigger: 'scroll', tween: { method: 'from', opacity: 0, blur: 8, splitText: 'chars', stagger: 0.02, duration: 0.5, ease: 'power2.out' } },
  { id: 'split-chars-type', label: 'Typewriter', category: 'text', badge: 'chars', trigger: 'load', tween: { method: 'from', opacity: 0, splitText: 'chars', stagger: 0.035, duration: 0.08, ease: 'none' } },
  { id: 'split-chars-skew', label: 'Chars Skew', category: 'text', badge: 'chars', trigger: 'scroll', tween: { method: 'from', opacity: 0, x: 18, skewX: -14, splitText: 'chars', stagger: 0.022, duration: 0.55, ease: 'expo.out' } },
  { id: 'split-chars-center', label: 'Chars Center Out', category: 'text', badge: 'chars', trigger: 'scroll', tween: { method: 'from', opacity: 0, scale: 0.5, splitText: 'chars', stagger: 0.025, staggerFrom: 'center', duration: 0.55, ease: 'back.out(1.7)' } },
  { id: 'split-lines', label: 'Lines Glide', category: 'text', badge: 'lines', trigger: 'scroll', tween: { method: 'from', opacity: 0, y: 32, splitText: 'lines', stagger: 0.12, duration: 0.7, ease: 'power3.out' } },
  { id: 'split-lines-blur', label: 'Lines Blur', category: 'text', badge: 'lines', trigger: 'scroll', tween: { method: 'from', opacity: 0, y: 18, blur: 10, splitText: 'lines', stagger: 0.14, duration: 0.75, ease: 'power2.out' } },

  // Scroll Scrub (8)
  { id: 'parallax-up', label: 'Parallax Up', category: 'scroll', badge: 'scrub', trigger: 'scroll', scrollTrigger: { start: 'top bottom', end: 'bottom top', scrub: 1 }, tween: { method: 'to', y: -60, duration: 1, ease: 'none' } },
  { id: 'parallax-down', label: 'Parallax Down', category: 'scroll', badge: 'scrub', trigger: 'scroll', scrollTrigger: { start: 'top bottom', end: 'bottom top', scrub: 1 }, tween: { method: 'to', y: 60, duration: 1, ease: 'none' } },
  { id: 'scroll-drift-left', label: 'Drift Left', category: 'scroll', badge: 'scrub', trigger: 'scroll', scrollTrigger: { start: 'top bottom', end: 'bottom top', scrub: 0.8 }, tween: { method: 'to', x: -72, duration: 1, ease: 'none' } },
  { id: 'scroll-drift-right', label: 'Drift Right', category: 'scroll', badge: 'scrub', trigger: 'scroll', scrollTrigger: { start: 'top bottom', end: 'bottom top', scrub: 0.8 }, tween: { method: 'to', x: 72, duration: 1, ease: 'none' } },
  { id: 'scroll-zoom', label: 'Scroll Zoom', category: 'scroll', badge: 'scrub', trigger: 'scroll', scrollTrigger: { start: 'top 90%', end: 'bottom 20%', scrub: 0.5 }, tween: { method: 'from', scale: 0.82, opacity: 0.6, duration: 1, ease: 'none' } },
  { id: 'scroll-blur-in', label: 'Scroll Blur Focus', category: 'scroll', badge: 'scrub', trigger: 'scroll', scrollTrigger: { start: 'top 95%', end: 'center 55%', scrub: 0.6 }, tween: { method: 'from', blur: 12, opacity: 0.35, y: 24, duration: 1, ease: 'none' } },
  { id: 'scroll-tilt', label: 'Scroll Tilt', category: 'scroll', badge: 'scrub', trigger: 'scroll', scrollTrigger: { start: 'top bottom', end: 'bottom top', scrub: 1 }, tween: { method: 'fromTo', rotation: 6, fromVars: { rotation: -6 }, duration: 1, ease: 'none' } },
  { id: 'scroll-rotate', label: 'Scroll Spin', category: 'scroll', badge: 'scrub', trigger: 'scroll', scrollTrigger: { start: 'top bottom', end: 'bottom top', scrub: true }, tween: { method: 'to', rotation: 180, duration: 1, ease: 'none' } },

  // Reveal / ClipPath (8)
  { id: 'wipe-right', label: 'Wipe Right', category: 'reveal', badge: 'clip', trigger: 'scroll', tween: { method: 'fromTo', clipPath: 'inset(0% 0% 0% 0%)', fromVars: { clipPath: 'inset(0% 100% 0% 0%)', opacity: 1 }, duration: 0.85, ease: 'power3.out' } },
  { id: 'wipe-left', label: 'Wipe Left', category: 'reveal', badge: 'clip', trigger: 'scroll', tween: { method: 'fromTo', clipPath: 'inset(0% 0% 0% 0%)', fromVars: { clipPath: 'inset(0% 0% 0% 100%)', opacity: 1 }, duration: 0.85, ease: 'power3.out' } },
  { id: 'wipe-up', label: 'Wipe Up', category: 'reveal', badge: 'clip', trigger: 'scroll', tween: { method: 'fromTo', clipPath: 'inset(0% 0% 0% 0%)', fromVars: { clipPath: 'inset(100% 0% 0% 0%)', opacity: 1 }, duration: 0.85, ease: 'power3.out' } },
  { id: 'wipe-down', label: 'Wipe Down', category: 'reveal', badge: 'clip', trigger: 'scroll', tween: { method: 'fromTo', clipPath: 'inset(0% 0% 0% 0%)', fromVars: { clipPath: 'inset(0% 0% 100% 0%)', opacity: 1 }, duration: 0.85, ease: 'power3.out' } },
  { id: 'curtain-center', label: 'Curtain Open', category: 'reveal', badge: 'clip', trigger: 'scroll', tween: { method: 'fromTo', clipPath: 'inset(0% 0% 0% 0%)', fromVars: { clipPath: 'inset(0% 50% 0% 50%)', opacity: 1 }, duration: 0.9, ease: 'expo.out' } },
  { id: 'inset-box', label: 'Frame Expand', category: 'reveal', badge: 'clip', trigger: 'scroll', tween: { method: 'fromTo', clipPath: 'inset(0% 0% 0% 0% round 0px)', fromVars: { clipPath: 'inset(14% 14% 14% 14% round 24px)', opacity: 1 }, duration: 0.9, ease: 'expo.out' } },
  { id: 'diagonal-reveal', label: 'Diagonal Wipe', category: 'reveal', badge: 'clip', trigger: 'scroll', tween: { method: 'fromTo', clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', fromVars: { clipPath: 'polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)', opacity: 1 }, duration: 0.85, ease: 'power3.inOut' } },
  { id: 'circle-reveal', label: 'Circle Reveal', category: 'reveal', badge: 'clip', trigger: 'scroll', tween: { method: 'fromTo', clipPath: 'circle(100% at 50% 50%)', fromVars: { clipPath: 'circle(0% at 50% 50%)', opacity: 1 }, duration: 0.95, ease: 'power2.inOut' } },

  // Ambient / Loop (7)
  { id: 'float-loop', label: 'Float Gently', category: 'loop', badge: 'loop', trigger: 'load', repeat: -1, yoyo: true, tween: { method: 'to', y: -12, duration: 2, ease: 'power2.inOut' } },
  { id: 'drift-x-loop', label: 'Drift Horizontal', category: 'loop', badge: 'loop', trigger: 'load', repeat: -1, yoyo: true, tween: { method: 'to', x: 14, duration: 2.4, ease: 'sine.inOut' } },
  { id: 'pulse-loop', label: 'Pulse Soft', category: 'loop', badge: 'loop', trigger: 'load', repeat: -1, yoyo: true, tween: { method: 'to', scale: 1.05, opacity: 0.88, duration: 1.4, ease: 'power1.inOut' } },
  { id: 'heartbeat-loop', label: 'Heartbeat', category: 'loop', badge: 'loop', trigger: 'load', repeat: -1, yoyo: true, tween: { method: 'to', scale: 1.1, duration: 0.45, ease: 'power2.out' } },
  { id: 'breathe-loop', label: 'Breathe', category: 'loop', badge: 'loop', trigger: 'load', repeat: -1, yoyo: true, tween: { method: 'to', scale: 1.03, opacity: 0.72, duration: 3, ease: 'sine.inOut' } },
  { id: 'pendulum-loop', label: 'Pendulum Swing', category: 'loop', badge: 'loop', trigger: 'load', repeat: -1, yoyo: true, tween: { method: 'fromTo', rotation: 8, transformOrigin: 'top center', fromVars: { rotation: -8 }, duration: 1.8, ease: 'sine.inOut' } },
  { id: 'spin-loop', label: 'Slow Spin', category: 'loop', badge: 'loop', trigger: 'load', repeat: -1, yoyo: false, tween: { method: 'to', rotation: 360, duration: 8, ease: 'none' } },

  // Interactive: Hover / Click (5)
  { id: 'hover-lift', label: 'Lift Up', category: 'interactive', badge: 'hover', trigger: 'hover', tween: { method: 'to', y: -8, scale: 1.02, duration: 0.28, ease: 'power2.out' } },
  { id: 'hover-tilt', label: 'Tilt Nudge', category: 'interactive', badge: 'hover', trigger: 'hover', tween: { method: 'to', rotation: 3, scale: 1.03, duration: 0.3, ease: 'back.out(1.7)' } },
  { id: 'click-press', label: 'Press Tap', category: 'interactive', badge: 'click', trigger: 'click', repeat: 1, yoyo: true, tween: { method: 'to', scale: 0.93, duration: 0.14, ease: 'power2.out' } },
  { id: 'click-pulse', label: 'Pulse Click', category: 'interactive', badge: 'click', trigger: 'click', repeat: 1, yoyo: true, tween: { method: 'to', scale: 1.09, duration: 0.2, ease: 'power2.out' } },
  { id: 'click-wiggle', label: 'Wiggle Shake', category: 'interactive', badge: 'click', trigger: 'click', repeat: 3, yoyo: true, tween: { method: 'fromTo', x: 6, fromVars: { x: -6 }, duration: 0.08, ease: 'power1.inOut' } },

  // Exit (4)
  { id: 'fade-out-down', label: 'Fade Out Down', category: 'exit', badge: 'exit', trigger: 'click', tween: { method: 'to', opacity: 0, y: 28, duration: 0.45, ease: 'power2.in' } },
  { id: 'shrink-out', label: 'Shrink Out', category: 'exit', badge: 'exit', trigger: 'click', tween: { method: 'to', opacity: 0, scale: 0.8, duration: 0.4, ease: 'back.in(1.4)' } },
  { id: 'blur-out', label: 'Blur Out', category: 'exit', badge: 'exit', trigger: 'click', tween: { method: 'to', opacity: 0, blur: 12, duration: 0.45, ease: 'power2.in' } },
  { id: 'wipe-out-left', label: 'Wipe Out Left', category: 'exit', badge: 'exit', trigger: 'click', tween: { method: 'to', clipPath: 'inset(0% 100% 0% 0%)', duration: 0.5, ease: 'power3.in' } },
];
