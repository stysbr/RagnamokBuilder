import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { MotionTimeline } from '@shared/motion';
import { buildGsapTimeline, mediaQueryFor } from '@shared/gsapPlayer';

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    __RGMX_TIMELINES__?: MotionTimeline[];
    gsap?: typeof gsap;
    ScrollTrigger?: typeof ScrollTrigger;
  }
}

function mountTimeline(engine: typeof gsap, tlConfig: MotionTimeline): () => void {
  const handle = buildGsapTimeline(engine, document, tlConfig, { previewMode: false });

  if (tlConfig.trigger === 'click' || tlConfig.trigger === 'hover') {
    const firstTarget = tlConfig.tweens[0]?.targetId ?? '';
    const sel = tlConfig.triggerSelector?.trim() || '';
    let triggerEl: Element | null = null;
    if (sel) {
      try {
        triggerEl = document.querySelector(sel);
      } catch {
        triggerEl = null;
      }
    }
    if (!triggerEl && firstTarget) {
      const escaped = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(firstTarget) : firstTarget.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      triggerEl = document.querySelector(`[data-rgmx-id="${escaped}"]`) ?? document.getElementById(firstTarget);
    }
    if (triggerEl) {
      if (tlConfig.trigger === 'click') {
        const onClick = () => handle.timeline.restart();
        triggerEl.addEventListener('click', onClick);
        return () => {
          triggerEl.removeEventListener('click', onClick);
          handle.revert();
        };
      }
      const onEnter = () => handle.timeline.play();
      const onLeave = () => handle.timeline.reverse();
      triggerEl.addEventListener('mouseenter', onEnter);
      triggerEl.addEventListener('mouseleave', onLeave);
      return () => {
        triggerEl.removeEventListener('mouseenter', onEnter);
        triggerEl.removeEventListener('mouseleave', onLeave);
        handle.revert();
      };
    }
  }

  return () => handle.revert();
}

export function initRagnamoxMotion(timelines: MotionTimeline[]): void {
  if (timelines.length === 0) return;

  window.gsap = window.gsap ?? gsap;
  window.ScrollTrigger = window.ScrollTrigger ?? ScrollTrigger;

  const engine = window.gsap;
  if (window.ScrollTrigger && typeof engine.registerPlugin === 'function') {
    engine.registerPlugin(window.ScrollTrigger);
  }

  const prefersReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const mm = engine.matchMedia();

  for (const tlConfig of timelines) {
    if (tlConfig.enabled === false) continue;
    if (prefersReduced && tlConfig.respectReducedMotion !== false) continue;

    const mq = mediaQueryFor(tlConfig.matchMedia);
    if (mq) {
      mm.add(mq, () => mountTimeline(engine, tlConfig));
    } else {
      mountTimeline(engine, tlConfig);
    }
  }
}

if (typeof window !== 'undefined' && Array.isArray(window.__RGMX_TIMELINES__)) {
  const run = () => initRagnamoxMotion(window.__RGMX_TIMELINES__ ?? []);
  if (document.readyState !== 'loading') {
    run();
  } else {
    document.addEventListener('DOMContentLoaded', run);
  }
}
