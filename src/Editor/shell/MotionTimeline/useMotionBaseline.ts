import { useEffect, useRef, useState } from 'react';
import type { GsapTweenConfig, MotionTimeline } from '@shared/motion';

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function stableJson(value: unknown): string {
  return JSON.stringify(value);
}

/**
 * Tracks last-saved timeline baselines (plus initial state of unsaved timelines/steps)
 * so users can revert Motion Studio adjustments back to the previous working settings.
 */
export function useMotionBaseline(
  pageId: number,
  dirty: boolean,
  timelines: MotionTimeline[],
) {
  const [version, setVersion] = useState(0);
  const lastPageIdRef = useRef<number>(pageId);
  const prevDirtyRef = useRef<boolean>(dirty);
  const savedTimelinesRef = useRef<Map<string, MotionTimeline>>(new Map());
  const initialTimelinesRef = useRef<Map<string, MotionTimeline>>(new Map());
  const initialTweensRef = useRef<Map<string, GsapTweenConfig>>(new Map());
  const initializedRef = useRef(false);

  const captureSaved = (list: MotionTimeline[]) => {
    const nextSaved = new Map<string, MotionTimeline>();
    const nextInitialTl = new Map<string, MotionTimeline>();
    const nextInitialTw = new Map<string, GsapTweenConfig>();
    for (const tl of list) {
      const cloned = cloneJson(tl);
      nextSaved.set(tl.id, cloned);
      nextInitialTl.set(tl.id, cloned);
      for (const tw of tl.tweens) {
        nextInitialTw.set(`${tl.id}:${tw.id}`, cloneJson(tw));
      }
    }
    savedTimelinesRef.current = nextSaved;
    initialTimelinesRef.current = nextInitialTl;
    initialTweensRef.current = nextInitialTw;
    setVersion((v) => v + 1);
  };

  // Seed initial baseline once, and refresh whenever page switches or changes are saved (dirty: true -> false).
  useEffect(() => {
    const pageChanged = lastPageIdRef.current !== pageId;
    const justSaved = prevDirtyRef.current && !dirty;
    lastPageIdRef.current = pageId;
    prevDirtyRef.current = dirty;

    if (!initializedRef.current || pageChanged || justSaved || !dirty) {
      initializedRef.current = true;
      captureSaved(timelines);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId, dirty]);

  // Also record the first-seen snapshot of newly created timelines/steps while editing.
  useEffect(() => {
    let changed = false;
    for (const tl of timelines) {
      if (!initialTimelinesRef.current.has(tl.id)) {
        initialTimelinesRef.current.set(tl.id, cloneJson(tl));
        changed = true;
      }
      for (const tw of tl.tweens) {
        const key = `${tl.id}:${tw.id}`;
        if (!initialTweensRef.current.has(key)) {
          initialTweensRef.current.set(key, cloneJson(tw));
          changed = true;
        }
      }
    }
    if (changed) setVersion((v) => v + 1);
  }, [timelines]);

  void version;

  const getBaselineTimeline = (timelineId: string): MotionTimeline | null => {
    const base = savedTimelinesRef.current.get(timelineId) ?? initialTimelinesRef.current.get(timelineId);
    return base ? cloneJson(base) : null;
  };

  const getBaselineTween = (timelineId: string, tweenId: string): GsapTweenConfig | null => {
    const savedTl = savedTimelinesRef.current.get(timelineId);
    const savedTw = savedTl?.tweens.find((t) => t.id === tweenId);
    const base = savedTw ?? initialTweensRef.current.get(`${timelineId}:${tweenId}`);
    return base ? cloneJson(base) : null;
  };

  const isTimelineModified = (timeline: MotionTimeline | null): boolean => {
    if (!timeline) return false;
    const base = savedTimelinesRef.current.get(timeline.id) ?? initialTimelinesRef.current.get(timeline.id);
    if (!base) return false;
    return stableJson(base) !== stableJson(timeline);
  };

  const isTweenModified = (timelineId: string, tween: GsapTweenConfig | null): boolean => {
    if (!tween) return false;
    const savedTl = savedTimelinesRef.current.get(timelineId);
    const savedTw = savedTl?.tweens.find((t) => t.id === tween.id);
    const base = savedTw ?? initialTweensRef.current.get(`${timelineId}:${tween.id}`);
    if (!base) return false;
    return stableJson(base) !== stableJson(tween);
  };

  return {
    getBaselineTimeline,
    getBaselineTween,
    isTimelineModified,
    isTweenModified,
  };
}
