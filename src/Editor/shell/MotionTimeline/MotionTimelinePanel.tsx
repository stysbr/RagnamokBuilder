import { useEffect, useState, type MouseEvent } from 'react';
import {
  ChevronDownIcon,
  ChevronRightIcon,
  CopyIcon,
  GearIcon,
  PauseIcon,
  PlayIcon,
  ResetIcon,
  StopIcon,
  TrashIcon,
} from '@radix-ui/react-icons';
import { computeTimelineDuration, type GsapTweenConfig, type MotionTimeline } from '@shared/motion';
import { motionPreviewBus } from '@shared/motionPreviewBus';
import { useEditorStore } from '../../store/useEditorStore';
import { MotionContextMenu, type MotionMenuState } from './MotionContextMenu';
import { TimelineSettingsBar } from './TimelineSettingsBar';
import { TweenDetailDrawer } from './TweenDetailDrawer';
import { useMotionBaseline } from './useMotionBaseline';

type TweenClipboard = Omit<GsapTweenConfig, 'id' | 'targetId' | 'selector'>;

export function MotionTimelinePanel({ selectedElementId }: { selectedElementId: string | null }) {
  const pageId = useEditorStore((s) => s.pageId);
  const dirty = useEditorStore((s) => s.dirty);
  const timelines = useEditorStore((s) => s.timelines);
  const setTimelines = useEditorStore((s) => s.setTimelines);
  const elementsById = useEditorStore((s) => s.elementsById);
  const selectElement = useEditorStore((s) => s.selectElement);
  const {
    getBaselineTimeline,
    getBaselineTween,
    isTimelineModified,
    isTweenModified,
  } = useMotionBaseline(pageId, dirty, timelines);
  const [playhead, setPlayhead] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [collapsed, setCollapsed] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedTweenId, setSelectedTweenId] = useState<string | null>(null);
  const [ctxMenu, setCtxMenu] = useState<MotionMenuState | null>(null);
  const [stepClipboard, setStepClipboard] = useState<TweenClipboard | null>(null);

  const safeIdx = activeIdx < timelines.length ? activeIdx : 0;
  const active = timelines[safeIdx] ?? null;
  const totalDuration = active ? Math.max(0.5, computeTimelineDuration(active)) : 1;
  const selectedTween = active?.tweens.find((t) => t.id === selectedTweenId) ?? active?.tweens[0] ?? null;

  useEffect(() => {
    return motionPreviewBus.subscribeStatus((st) => {
      setPlaying(st.playing);
      setPlayhead(st.time);
    });
  }, []);

  const commit = (next: MotionTimeline[]) => setTimelines(next);

  const updateActive = (nextActive: MotionTimeline) => {
    commit(timelines.map((tl, idx) => (idx === safeIdx ? nextActive : tl)));
  };

  const addTimeline = () => {
    const id = `tl_${Math.random().toString(16).slice(2, 7)}`;
    const next: MotionTimeline = {
      id,
      name: `Timeline ${timelines.length + 1}`,
      enabled: true,
      trigger: 'scroll',
      matchMedia: 'all',
      respectReducedMotion: true,
      scrollTrigger: {
        trigger: `#${selectedElementId ?? 'rgmx_root'}`,
        start: 'top 80%',
        end: 'bottom 20%',
        scrub: false,
        pin: false,
        pinSpacing: true,
        toggleActions: 'play none none reverse',
        once: false,
        markers: false,
      },
      tweens: [],
    };
    commit([...timelines, next]);
    setActiveIdx(timelines.length);
    setCollapsed(false);
    setShowSettings(true);
  };

  const removeActiveTimeline = () => {
    if (!active) return;
    motionPreviewBus.dispatch({ type: 'stop' });
    setCtxMenu(null);
    const next = timelines.filter((_, i) => i !== safeIdx);
    commit(next);
    setActiveIdx(Math.max(0, safeIdx - 1));
    setSelectedTweenId(null);
  };

  const addTween = () => {
    const targetId = selectedElementId ?? 'rgmx_root';
    const tween: GsapTweenConfig = {
      id: `tw_${Math.random().toString(16).slice(2, 7)}`,
      targetId,
      method: 'from',
      duration: 0.8,
      delay: 0,
      ease: 'power2.out',
      stagger: 0,
      opacity: 0,
      y: 28,
    };

    if (!active) {
      commit([{
        id: 'tl_main',
        name: 'Main Timeline',
        enabled: true,
        trigger: 'scroll',
        matchMedia: 'all',
        respectReducedMotion: true,
        scrollTrigger: {
          trigger: `#${targetId}`,
          start: 'top 80%',
          end: 'bottom 20%',
          scrub: false,
          pin: false,
          pinSpacing: true,
          toggleActions: 'play none none reverse',
          once: false,
          markers: false,
        },
        tweens: [tween],
      }]);
      setSelectedTweenId(tween.id);
      setCollapsed(false);
      return;
    }

    updateActive({ ...active, tweens: [...active.tweens, tween] });
    setSelectedTweenId(tween.id);
    setCollapsed(false);
  };

  const updateTween = (tweenId: string, patch: Partial<GsapTweenConfig>) => {
    if (!active) return;
    updateActive({ ...active, tweens: active.tweens.map((t) => (t.id === tweenId ? { ...t, ...patch } : t)) });
  };

  const duplicateTween = (tweenId: string) => {
    if (!active) return;
    const idx = active.tweens.findIndex((t) => t.id === tweenId);
    const src = active.tweens[idx];
    if (!src) return;
    const copy: GsapTweenConfig = {
      ...src,
      id: `tw_${Math.random().toString(16).slice(2, 7)}`,
      fromVars: src.fromVars ? { ...src.fromVars } : undefined,
    };
    const nextTweens = [...active.tweens];
    nextTweens.splice(idx + 1, 0, copy);
    updateActive({ ...active, tweens: nextTweens });
    setSelectedTweenId(copy.id);
  };

  const moveTween = (tweenId: string, direction: 'up' | 'down') => {
    if (!active) return;
    const idx = active.tweens.findIndex((t) => t.id === tweenId);
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || targetIdx < 0 || targetIdx >= active.tweens.length) return;
    const nextTweens = [...active.tweens];
    const [item] = nextTweens.splice(idx, 1);
    if (!item) return;
    nextTweens.splice(targetIdx, 0, item);
    updateActive({ ...active, tweens: nextTweens });
    setSelectedTweenId(item.id);
  };

  const removeTween = (tweenId: string) => {
    if (!active) return;
    motionPreviewBus.dispatch({ type: 'stop' });
    setCtxMenu((prev) => (prev?.tweenId === tweenId ? null : prev));
    const nextTweens = active.tweens.filter((t) => t.id !== tweenId);
    updateActive({ ...active, tweens: nextTweens });
    if (selectedTweenId === tweenId) setSelectedTweenId(nextTweens[0]?.id ?? null);
  };

  const copyStepSettings = (tween: GsapTweenConfig) => {
    const { id: _id, targetId: _tid, selector: _sel, ...rest } = tween;
    setStepClipboard({
      ...rest,
      fromVars: rest.fromVars ? { ...rest.fromVars } : undefined,
    });
  };

  const pasteStepSettings = (tweenId: string) => {
    if (!stepClipboard) return;
    updateTween(tweenId, {
      ...stepClipboard,
      fromVars: stepClipboard.fromVars ? { ...stepClipboard.fromVars } : undefined,
    });
  };

  const openTrackMenu = (e: MouseEvent, tweenId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedTweenId(tweenId);
    setCtxMenu({ tweenId, x: e.clientX, y: e.clientY });
  };

  const revertActiveTimeline = () => {
    if (!active) return;
    const base = getBaselineTimeline(active.id);
    if (!base) return;
    motionPreviewBus.dispatch({ type: 'stop' });
    setCtxMenu(null);
    updateActive(base);
    if (!base.tweens.some((t) => t.id === selectedTweenId)) {
      setSelectedTweenId(base.tweens[0]?.id ?? null);
    }
  };

  const revertTween = (tweenId: string) => {
    if (!active) return;
    const base = getBaselineTween(active.id, tweenId);
    if (!base) return;
    motionPreviewBus.dispatch({ type: 'stop' });
    updateActive({
      ...active,
      tweens: active.tweens.map((t) => (t.id === tweenId ? base : t)),
    });
  };

  const resetTween = (tweenId: string) => {
    if (!active) return;
    motionPreviewBus.dispatch({ type: 'stop' });
    updateTween(tweenId, {
      method: 'from',
      duration: 0.8,
      delay: 0,
      position: '',
      ease: 'power2.out',
      stagger: 0,
      splitText: 'none',
      opacity: 0,
      x: undefined,
      y: 28,
      scale: undefined,
      rotation: undefined,
      skewX: undefined,
      skewY: undefined,
      blur: undefined,
      transformOrigin: '',
      backgroundColor: '',
      clipPath: '',
      fromVars: undefined,
    });
  };

  const handlePlayPause = () => {
    if (!active) return;
    if (playing) {
      motionPreviewBus.dispatch({ type: 'pause' });
    } else {
      motionPreviewBus.dispatch({ type: 'play', timelineId: active.id });
    }
  };

  const handleRestart = () => {
    if (!active) return;
    motionPreviewBus.dispatch({ type: 'restart', timelineId: active.id });
  };

  const handleReset = () => {
    motionPreviewBus.dispatch({ type: 'stop' });
  };

  const handleScrub = (time: number) => {
    setPlayhead(time);
    if (!active) return;
    motionPreviewBus.dispatch({ type: 'seek', timelineId: active.id, time });
  };

  const playheadPct = Math.min(100, Math.max(0, (playhead / totalDuration) * 100));
  const menuIdx = ctxMenu && active ? active.tweens.findIndex((t) => t.id === ctxMenu.tweenId) : -1;
  const menuTween = menuIdx >= 0 && active ? active.tweens[menuIdx] ?? null : null;
  const activeModified = isTimelineModified(active);
  const selectedModified = active ? isTweenModified(active.id, selectedTween) : false;
  const menuModified = active ? isTweenModified(active.id, menuTween) : false;

  return (
    <section className={`rgmx-ed-motion ${collapsed ? 'is-collapsed' : 'is-open'}`}>
      <header className="rgmx-mt-bar">
        <div className="rgmx-mt-bar__group">
          <button
            type="button"
            className="rgmx-ed-btn rgmx-mt-toggle"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? 'Expand Motion Studio' : 'Collapse Motion Studio'}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center' }}>{collapsed ? <ChevronRightIcon width={12} height={12} aria-hidden /> : <ChevronDownIcon width={12} height={12} aria-hidden />}</span>
            <strong>Motion Studio</strong>
            <span className="rgmx-mt-count">{timelines.length}</span>
          </button>
          {timelines.length > 0 && (
            <select
              className="rgmx-mt-select"
              value={safeIdx}
              aria-label="Active timeline"
              onChange={(e) => {
                motionPreviewBus.dispatch({ type: 'stop' });
                setCtxMenu(null);
                setActiveIdx(Number(e.target.value));
              }}
            >
              {timelines.map((tl, i) => (
                <option key={tl.id} value={i}>
                  {tl.name} · {tl.trigger} ({tl.tweens.length})
                </option>
              ))}
            </select>
          )}
          {active && (
            <div className="rgmx-mt-transport" role="group" aria-label="Playback controls">
              <button
                type="button"
                className={`rgmx-ed-btn ${playing ? 'rgmx-ed-btn--primary' : ''}`}
                onClick={handlePlayPause}
                disabled={active.tweens.length === 0}
                title={playing ? 'Pause preview on Canvas' : 'Play animation live on Canvas'}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                {playing ? <><PauseIcon width={11} height={11} aria-hidden /> Pause</> : <><PlayIcon width={11} height={11} aria-hidden /> Play</>}
              </button>
              <button
                type="button"
                className="rgmx-ed-btn"
                onClick={handleRestart}
                disabled={active.tweens.length === 0}
                title="Restart timeline from 0s"
                aria-label="Restart timeline"
              >
                <ResetIcon width={12} height={12} aria-hidden />
              </button>
              <button
                type="button"
                className="rgmx-ed-btn"
                onClick={handleReset}
                title="Stop & restore Canvas preview to default state"
                aria-label="Stop preview"
              >
                <StopIcon width={12} height={12} aria-hidden />
              </button>
            </div>
          )}
        </div>

        {!collapsed && active && (
          <div className="rgmx-mt-scrubber">
            <span className="rgmx-mt-time">{playhead.toFixed(2)}s</span>
            <input
              type="range"
              min={0}
              max={totalDuration}
              step={0.02}
              value={Math.min(playhead, totalDuration)}
              onChange={(e) => handleScrub(Number(e.target.value))}
              aria-label="Timeline scrubber"
            />
            <span className="rgmx-mt-time">{totalDuration.toFixed(2)}s</span>
          </div>
        )}

        <div className="rgmx-mt-bar__group">
          {!collapsed && active && (
            <>
              <button
                type="button"
                className={`rgmx-ed-btn ${showSettings ? 'rgmx-ed-btn--active' : ''}`}
                onClick={() => setShowSettings((v) => !v)}
                title="Trigger, ScrollTrigger & MatchMedia settings"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <GearIcon width={12} height={12} aria-hidden /> Trigger
              </button>
              {activeModified && (
                <button
                  type="button"
                  className="rgmx-ed-btn rgmx-mt-revert-btn is-dirty"
                  onClick={revertActiveTimeline}
                  title="Reset all changes in this timeline to previous values"
                  aria-label="Reset timeline settings"
                >
                  <ResetIcon width={12} height={12} aria-hidden />
                </button>
              )}
              <button
                type="button"
                className="rgmx-ed-btn rgmx-ed-btn--danger"
                onClick={removeActiveTimeline}
                title="Delete current timeline"
                aria-label="Delete current timeline"
              >
                <TrashIcon width={12} height={12} aria-hidden />
              </button>
            </>
          )}
          <button type="button" className="rgmx-ed-btn" onClick={addTimeline} title="Create a new timeline">
            + Timeline
          </button>
          <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={addTween} title="Add a motion step for selected element">
            + Step {selectedElementId ? `(#${selectedElementId})` : ''}
          </button>
        </div>
      </header>

      {!collapsed && (
        <div className={`rgmx-mt-scroll ${showSettings ? 'has-settings' : ''}`}>
          {active && showSettings && <TimelineSettingsBar timeline={active} onChange={updateActive} />}

          {!active || active.tweens.length === 0 ? (
            <div className="rgmx-mt-empty">
              <p>
                No motion steps in this timeline yet. Select an element on the Canvas and click <strong>+ Step</strong>, or use Quick Presets in the right panel&apos;s <strong>Motion</strong> tab.
              </p>
              <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={addTween}>
                + Add First Step
              </button>
            </div>
          ) : (
            <div className="rgmx-mt-body">
              <div className="rgmx-mt-tracks-col">
                <div className="rgmx-mt-tracks-head">
                  <span>Steps ({active.tweens.length})</span>
                  <span className="rgmx-mt-hint">Right-click step for more actions</span>
                </div>
                <div className="rgmx-ed-tl-tracks">
                  {active.tweens.map((tw, idx) => {
                    const leftPct = Math.min(96, (tw.delay / totalDuration) * 100);
                    const widthPct = Math.max(5, ((tw.method === 'set' ? 0.08 : tw.duration) / totalDuration) * 100);
                    const isSelected = selectedTween?.id === tw.id;
                    const label = tw.selector?.trim() || `#${tw.targetId}`;
                    return (
                      <div
                        key={tw.id}
                        role="button"
                        tabIndex={0}
                        className={`rgmx-ed-tl-row ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => setSelectedTweenId(tw.id)}
                        onContextMenu={(e) => openTrackMenu(e, tw.id)}
                        onKeyDown={(e) => {
                          if (e.target !== e.currentTarget) return;
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedTweenId(tw.id);
                          } else if (e.key === 'Delete' || e.key === 'Backspace') {
                            e.preventDefault();
                            removeTween(tw.id);
                          }
                        }}
                      >
                        <button
                          type="button"
                          className="rgmx-mt-play-mini"
                          onClick={(e) => {
                            e.stopPropagation();
                            motionPreviewBus.dispatch({ type: 'previewTween', timelineId: active.id, tweenId: tw.id });
                          }}
                          title="Preview this step on Canvas"
                          aria-label="Preview step"
                        >
                          <PlayIcon width={10} height={10} aria-hidden />
                        </button>
                        <code
                          className="rgmx-ed-id-pill"
                          title={`${label} (double-click to select on Canvas)`}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            if (elementsById[tw.targetId]) selectElement(tw.targetId);
                          }}
                        >
                          <span className="rgmx-mt-step-num">{idx + 1}.</span> {label}
                        </code>
                        <div className="rgmx-ed-tl-lane">
                          <div className="rgmx-ed-tl-bar" style={{ left: `${leftPct}%`, width: `${widthPct}%` }}>
                            {tw.method} · {tw.duration}s{tw.splitText && tw.splitText !== 'none' ? ` · ${tw.splitText}` : ''}
                          </div>
                          <div className="rgmx-mt-playhead-line" style={{ left: `${playheadPct}%` }} />
                        </div>
                        <span className="rgmx-mt-ease-badge" title={tw.ease}>{tw.ease}</span>
                        <div className="rgmx-mt-row-actions" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="rgmx-mt-icon-btn"
                            onClick={() => duplicateTween(tw.id)}
                            title="Duplicate step"
                            aria-label="Duplicate step"
                          >
                            <CopyIcon width={11} height={11} aria-hidden />
                          </button>
                          <button
                            type="button"
                            className="rgmx-mt-icon-btn is-danger"
                            onClick={() => removeTween(tw.id)}
                            title="Delete step"
                            aria-label="Delete step"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {selectedTween && (
                <TweenDetailDrawer
                  tween={selectedTween}
                  baseline={getBaselineTween(active.id, selectedTween.id)}
                  isModified={selectedModified}
                  onRevert={() => revertTween(selectedTween.id)}
                  onChange={(patch) => updateTween(selectedTween.id, patch)}
                  onPreview={() => motionPreviewBus.dispatch({ type: 'previewTween', timelineId: active.id, tweenId: selectedTween.id })}
                  onDuplicate={() => duplicateTween(selectedTween.id)}
                  onDelete={() => removeTween(selectedTween.id)}
                />
              )}
            </div>
          )}
        </div>
      )}

      <MotionContextMenu
        menu={ctxMenu}
        tween={menuTween}
        index={menuIdx}
        total={active?.tweens.length ?? 0}
        canFocusElement={Boolean(menuTween && elementsById[menuTween.targetId])}
        canRevert={menuModified}
        hasClipboard={stepClipboard !== null}
        onClose={() => setCtxMenu(null)}
        onPreview={() => {
          if (active && menuTween) {
            motionPreviewBus.dispatch({ type: 'previewTween', timelineId: active.id, tweenId: menuTween.id });
          }
        }}
        onFocusElement={() => {
          if (menuTween && elementsById[menuTween.targetId]) selectElement(menuTween.targetId);
        }}
        onDuplicate={() => menuTween && duplicateTween(menuTween.id)}
        onMoveUp={() => menuTween && moveTween(menuTween.id, 'up')}
        onMoveDown={() => menuTween && moveTween(menuTween.id, 'down')}
        onCopySettings={() => menuTween && copyStepSettings(menuTween)}
        onPasteSettings={() => menuTween && pasteStepSettings(menuTween.id)}
        onResetDelay={() => menuTween && updateTween(menuTween.id, { delay: 0, position: '' })}
        onRevertStep={() => menuTween && revertTween(menuTween.id)}
        onResetStep={() => menuTween && resetTween(menuTween.id)}
        onDelete={() => menuTween && removeTween(menuTween.id)}
      />
    </section>
  );
}
