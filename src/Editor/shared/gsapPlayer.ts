import type { gsap as GsapType } from 'gsap';
import type { GsapAnimProps, GsapTweenConfig, MotionMatchMedia, MotionTimeline } from './motion';

function escapeId(id: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(id);
  }
  return id.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function resolveMotionTargets(doc: Document, tween: GsapTweenConfig): HTMLElement[] {
  const rawSelector = tween.selector?.trim();
  if (rawSelector) {
    try {
      return Array.from(doc.querySelectorAll<HTMLElement>(rawSelector));
    } catch {
      return [];
    }
  }
  if (!tween.targetId) return [];
  // Prefer data-rgmx-id so custom _cssId values and component/loop clones remain targetable.
  const byDataId = Array.from(doc.querySelectorAll<HTMLElement>(`[data-rgmx-id="${escapeId(tween.targetId)}"]`));
  if (byDataId.length > 0) return byDataId;
  const byId = doc.getElementById(tween.targetId);
  return byId ? [byId] : [];
}

interface SplitTextNodeRecord {
  parent: Node;
  original: Text;
  inserted: Node[];
}

function collectSplitTextNodes(root: Node, out: Text[]): void {
  for (const child of Array.from(root.childNodes)) {
    if (child.nodeType === 3) {
      if ((child.textContent ?? '').trim() !== '') {
        out.push(child as Text);
      }
      continue;
    }
    if (child.nodeType === 1) {
      const el = child as HTMLElement;
      // Never touch editor chrome portals (floating ID badge) or non-visual tags.
      const tag = el.tagName.toUpperCase();
      if (
        el.classList.contains('rgmx-ed-floating-id')
        || tag === 'SCRIPT'
        || tag === 'STYLE'
        || tag === 'SVG'
      ) {
        continue;
      }
      collectSplitTextNodes(el, out);
    }
  }
}

function applySplitText(
  doc: Document,
  elements: HTMLElement[],
  mode: 'chars' | 'words' | 'lines',
  records: SplitTextNodeRecord[],
): HTMLElement[] {
  const units: HTMLElement[] = [];
  for (const el of elements) {
    const textNodes: Text[] = [];
    collectSplitTextNodes(el, textNodes);
    for (const textNode of textNodes) {
      const parent = textNode.parentNode;
      if (!parent) continue;
      const text = textNode.textContent ?? '';
      const pieces =
        mode === 'chars'
          ? Array.from(text)
          : mode === 'words'
            ? text.split(/(\s+)/)
            : text.split(/\n+/);

      const frag = doc.createDocumentFragment();
      const inserted: Node[] = [];
      for (const piece of pieces) {
        if (piece === '') continue;
        if (mode === 'words' && /^\s+$/.test(piece)) {
          const ws = doc.createTextNode(piece);
          frag.appendChild(ws);
          inserted.push(ws);
          continue;
        }
        const span = doc.createElement('span');
        span.dataset.rgmxSplit = '1';
        span.style.display = mode === 'lines' ? 'block' : 'inline-block';
        span.style.willChange = 'transform, opacity';
        span.textContent = piece === ' ' ? '\u00A0' : piece;
        frag.appendChild(span);
        inserted.push(span);
        units.push(span);
      }

      parent.insertBefore(frag, textNode);
      parent.removeChild(textNode);
      records.push({ parent, original: textNode, inserted });
    }
  }
  return units;
}

function toGsapVars(props: GsapAnimProps): Record<string, unknown> {
  const vars: Record<string, unknown> = {};
  if (props.opacity !== undefined) vars.opacity = props.opacity;
  if (props.x !== undefined) vars.x = props.x;
  if (props.y !== undefined) vars.y = props.y;
  if (props.scale !== undefined) vars.scale = props.scale;
  if (props.rotation !== undefined) vars.rotation = props.rotation;
  if (props.skewX !== undefined) vars.skewX = props.skewX;
  if (props.skewY !== undefined) vars.skewY = props.skewY;
  if (props.transformOrigin) vars.transformOrigin = props.transformOrigin;
  if (props.backgroundColor) vars.backgroundColor = props.backgroundColor;
  if (props.color) vars.color = props.color;
  if (props.borderRadius) vars.borderRadius = props.borderRadius;
  if (props.clipPath) vars.clipPath = props.clipPath;
  if (props.blur !== undefined && props.blur >= 0) vars.filter = `blur(${props.blur}px)`;
  return vars;
}

export interface BuiltTimelineHandle {
  timeline: gsap.core.Timeline;
  revert: () => void;
}

export function buildGsapTimeline(
  engine: typeof GsapType,
  doc: Document,
  tlConfig: MotionTimeline,
  options: { previewMode: boolean },
): BuiltTimelineHandle {
  const splitRecords: SplitTextNodeRecord[] = [];
  const isEventTriggered = !options.previewMode && (tlConfig.trigger === 'click' || tlConfig.trigger === 'hover');
  const tlVars: gsap.TimelineVars = {
    paused: options.previewMode || isEventTriggered,
  };

  if (!options.previewMode && tlConfig.repeat !== undefined && tlConfig.repeat !== 0) {
    tlVars.repeat = tlConfig.repeat;
  } else if (options.previewMode && tlConfig.repeat !== undefined && tlConfig.repeat > 0) {
    tlVars.repeat = tlConfig.repeat;
  }
  if (tlConfig.yoyo) {
    tlVars.yoyo = true;
  }

  if (!options.previewMode && tlConfig.trigger === 'scroll' && tlConfig.scrollTrigger) {
    const st = tlConfig.scrollTrigger;
    let triggerEl: Element | string | undefined;
    if (st.trigger) {
      try {
        triggerEl = doc.querySelector(st.trigger) ?? undefined;
      } catch {
        triggerEl = undefined;
      }
    }
    if (!triggerEl && tlConfig.tweens[0]?.targetId) {
      const tid = tlConfig.tweens[0].targetId;
      triggerEl = doc.querySelector(`[data-rgmx-id="${escapeId(tid)}"]`) ?? doc.getElementById(tid) ?? undefined;
    }
    tlVars.scrollTrigger = {
      trigger: triggerEl,
      start: st.start || 'top 80%',
      end: st.end || 'bottom 20%',
      scrub: st.scrub,
      pin: st.pin,
      pinSpacing: st.pinSpacing ?? true,
      markers: st.markers,
      toggleActions: st.toggleActions || 'play none none none',
      once: st.once ?? false,
    };
  }

  const tl = engine.timeline(tlVars);

  for (const tw of tlConfig.tweens) {
    const rawTargets = resolveMotionTargets(doc, tw);
    if (rawTargets.length === 0) continue;

    const targets =
      tw.splitText && tw.splitText !== 'none'
        ? applySplitText(doc, rawTargets, tw.splitText, splitRecords)
        : rawTargets;

    if (targets.length === 0) continue;

    const baseVars: gsap.TweenVars = {
      ...toGsapVars(tw),
      duration: tw.method === 'set' ? 0 : Math.max(0.01, tw.duration),
      ease: tw.ease || 'power2.out',
    };

    if (tw.stagger && tw.stagger > 0) {
      baseVars.stagger = { each: tw.stagger, from: tw.staggerFrom ?? 'start' };
    }
    if (tw.repeat !== undefined && tw.repeat !== 0) {
      // Avoid infinite repeat doubling on preview mode or when parent timeline already repeats.
      const isParentInfinite = tlVars.repeat === -1;
      if (!options.previewMode && !isParentInfinite) {
        baseVars.repeat = tw.repeat;
      } else if (options.previewMode && tw.repeat > 0) {
        baseVars.repeat = tw.repeat;
      }
    }
    if (tw.yoyo) baseVars.yoyo = true;

    const pos: gsap.Position = tw.position && tw.position.trim() !== '' ? tw.position.trim() : tw.delay;

    if (tw.method === 'set') {
      tl.set(targets, toGsapVars(tw), pos);
    } else if (tw.method === 'from') {
      tl.from(targets, isEventTriggered ? { ...baseVars, immediateRender: false } : baseVars, pos);
    } else if (tw.method === 'fromTo') {
      const fromVars = toGsapVars(tw.fromVars ?? {});
      tl.fromTo(targets, fromVars, isEventTriggered ? { ...baseVars, immediateRender: false } : baseVars, pos);
    } else {
      tl.to(targets, baseVars, pos);
    }
  }

  const revert = () => {
    tl.revert();
    tl.kill();
    for (let i = splitRecords.length - 1; i >= 0; i -= 1) {
      const rec = splitRecords[i];
      if (!rec || !rec.parent.isConnected) continue;
      const first = rec.inserted[0];
      if (first && first.parentNode === rec.parent) {
        rec.parent.insertBefore(rec.original, first);
      }
      for (const node of rec.inserted) {
        if (node.parentNode === rec.parent) {
          rec.parent.removeChild(node);
        }
      }
    }
  };

  return { timeline: tl, revert };
}

export function mediaQueryFor(mode: MotionMatchMedia | undefined): string | null {
  if (mode === 'desktop') return '(min-width: 1025px)';
  if (mode === 'tablet') return '(max-width: 1024px) and (min-width: 768px)';
  if (mode === 'mobile') return '(max-width: 767px)';
  return null;
}
