import { useEffect, useRef, type RefObject } from 'react';
import { gsap } from 'gsap';
import { buildGsapTimeline, type BuiltTimelineHandle } from '@shared/gsapPlayer';
import { motionPreviewBus } from '@shared/motionPreviewBus';
import type { MotionTimeline } from '@shared/motion';
import { useEditorStore } from '../store/useEditorStore';

interface ActivePreview {
  timelineId: string;
  key: string;
  handle: BuiltTimelineHandle;
}

export function useCanvasMotionPreview(iframeRef: RefObject<HTMLIFrameElement | null>): void {
  const activeRef = useRef<ActivePreview | null>(null);

  useEffect(() => {
    const cleanup = () => {
      if (activeRef.current) {
        activeRef.current.handle.revert();
        activeRef.current = null;
      }
      motionPreviewBus.emitStatus({ playing: false, time: 0, duration: 0, timelineId: null });
    };

    const buildFor = (tlConfig: MotionTimeline, key: string): BuiltTimelineHandle | null => {
      const doc = iframeRef.current?.contentDocument;
      if (!doc) return null;

      if (activeRef.current) {
        activeRef.current.handle.revert();
        activeRef.current = null;
      }

      const handle = buildGsapTimeline(gsap, doc, tlConfig, { previewMode: true });
      const totalDur = Math.max(0.01, handle.timeline.duration());

      handle.timeline.eventCallback('onUpdate', () => {
        motionPreviewBus.emitStatus({
          playing: !handle.timeline.paused(),
          time: Number(handle.timeline.time().toFixed(2)),
          duration: Number(totalDur.toFixed(2)),
          timelineId: tlConfig.id,
        });
      });

      handle.timeline.eventCallback('onComplete', () => {
        motionPreviewBus.emitStatus({
          playing: false,
          time: Number(totalDur.toFixed(2)),
          duration: Number(totalDur.toFixed(2)),
          timelineId: tlConfig.id,
        });
      });

      activeRef.current = { timelineId: tlConfig.id, key, handle };
      return handle;
    };

    const unsub = motionPreviewBus.subscribeCommand((cmd) => {
      if (cmd.type === 'stop') {
        cleanup();
        return;
      }

      if (cmd.type === 'pause') {
        if (activeRef.current) {
          const tl = activeRef.current.handle.timeline;
          tl.pause();
          motionPreviewBus.emitStatus({
            playing: false,
            time: Number(tl.time().toFixed(2)),
            duration: Number(Math.max(0.01, tl.duration()).toFixed(2)),
            timelineId: activeRef.current.timelineId,
          });
        }
        return;
      }

      if (cmd.type === 'previewDraft') {
        const handle = buildFor(cmd.timeline, `draft:${cmd.timeline.id}:${Date.now()}`);
        if (handle) {
          handle.timeline.play(0);
        }
        return;
      }

      const timelines = useEditorStore.getState().timelines;
      const found = timelines.find((t) => t.id === cmd.timelineId);
      if (!found) return;

      if (cmd.type === 'previewTween') {
        const tween = found.tweens.find((tw) => tw.id === cmd.tweenId);
        if (!tween) return;
        const singleConfig: MotionTimeline = {
          ...found,
          repeat: 0,
          yoyo: false,
          tweens: [{ ...tween, delay: 0, position: '0' }],
        };
        const handle = buildFor(singleConfig, `tw:${tween.id}`);
        if (handle) {
          handle.timeline.play(0);
        }
        return;
      }

      const key = `tl:${found.id}:${found.repeat ?? 0}:${found.yoyo ? 1 : 0}:${found.trigger}:${JSON.stringify(found.tweens)}`;
      const reuse = activeRef.current && activeRef.current.key === key ? activeRef.current.handle : null;

      if (cmd.type === 'seek') {
        const handle = reuse ?? buildFor(found, key);
        if (handle) {
          handle.timeline.pause(Math.max(0, cmd.time));
          motionPreviewBus.emitStatus({
            playing: false,
            time: Number(handle.timeline.time().toFixed(2)),
            duration: Number(Math.max(0.01, handle.timeline.duration()).toFixed(2)),
            timelineId: found.id,
          });
        }
        return;
      }

      if (cmd.type === 'restart') {
        const handle = buildFor(found, key);
        if (handle) {
          handle.timeline.play(0);
        }
        return;
      }

      if (cmd.type === 'play') {
        const handle = reuse ?? buildFor(found, key);
        if (handle) {
          const dur = handle.timeline.duration();
          if (cmd.fromTime !== undefined) {
            handle.timeline.play(cmd.fromTime);
          } else if (handle.timeline.time() >= dur - 0.02) {
            handle.timeline.play(0);
          } else {
            handle.timeline.play();
          }
        }
      }
    });

    return () => {
      unsub();
      cleanup();
    };
  }, [iframeRef]);
}
