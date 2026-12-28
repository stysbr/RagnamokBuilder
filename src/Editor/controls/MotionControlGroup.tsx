import { useEffect, useState } from 'react';
import { CopyIcon, PlayIcon, StopIcon } from '@radix-ui/react-icons';
import { useEditorStore } from '../store/useEditorStore';
import { GSAP_EASINGS, type GsapTweenConfig, type MotionTimeline } from '@shared/motion';
import { GSAP_MOTION_PRESETS, PRESET_CATEGORIES, type GsapMotionPreset, type PresetCategory } from '@shared/motionPresets';
import { motionPreviewBus } from '@shared/motionPreviewBus';
import { SearchInput } from './SearchInput';

const numOrUndef = (raw: string): number | undefined => {
  if (raw.trim() === '') return undefined;
  const n = Number(raw);
  return Number.isNaN(n) ? undefined : n;
};

export function MotionControlGroup({ elementId }: { elementId: string }) {
  const timelines = useEditorStore((s) => s.timelines);
  const setTimelines = useEditorStore((s) => s.setTimelines);
  const [category, setCategory] = useState<PresetCategory>('entrance');
  const [query, setQuery] = useState('');
  const [expandedTweenId, setExpandedTweenId] = useState<string | null>(null);
  const [pendingPreset, setPendingPreset] = useState<GsapMotionPreset | null>(null);

  useEffect(() => {
    setPendingPreset(null);
    motionPreviewBus.dispatch({ type: 'stop' });
    return () => {
      motionPreviewBus.dispatch({ type: 'stop' });
    };
  }, [elementId]);

  const attached: Array<{ tl: MotionTimeline; tw: GsapTweenConfig }> = [];
  for (const tl of timelines) {
    for (const tw of tl.tweens) {
      if (tw.targetId === elementId) attached.push({ tl, tw });
    }
  }

  const q = query.trim().toLowerCase();
  const filteredPresets = GSAP_MOTION_PRESETS.filter((p) => {
    const catOk = q !== '' || p.category === category;
    const qOk = q === '' || p.label.toLowerCase().includes(q) || p.badge.toLowerCase().includes(q) || p.category.includes(q);
    return catOk && qOk;
  });

  const buildTweenFromPreset = (preset: GsapMotionPreset, twId: string): GsapTweenConfig => ({
    id: twId,
    targetId: elementId,
    method: preset.tween.method ?? 'from',
    duration: preset.tween.duration ?? 0.7,
    delay: preset.tween.delay ?? 0,
    ease: preset.tween.ease ?? 'power2.out',
    stagger: preset.tween.stagger ?? 0,
    splitText: preset.tween.splitText,
    opacity: preset.tween.opacity,
    x: preset.tween.x,
    y: preset.tween.y,
    scale: preset.tween.scale,
    rotation: preset.tween.rotation,
    skewX: preset.tween.skewX,
    skewY: preset.tween.skewY,
    blur: preset.tween.blur,
    clipPath: preset.tween.clipPath,
    fromVars: preset.tween.fromVars,
    // Loop repeats belong on the dedicated timeline so preview can stop cleanly without infinite nesting.
    repeat: preset.repeat === -1 ? undefined : preset.repeat,
    yoyo: preset.yoyo,
  });

  const previewPreset = (preset: GsapMotionPreset) => {
    setPendingPreset(preset);
    const draftTween = buildTweenFromPreset(preset, `draft_tw_${preset.id}`);
    const draftTimeline: MotionTimeline = {
      id: `draft_tl_${preset.id}`,
      name: preset.label,
      enabled: true,
      trigger: 'load',
      matchMedia: 'all',
      respectReducedMotion: true,
      repeat: preset.repeat === -1 ? 1 : (preset.repeat ?? 0),
      yoyo: Boolean(preset.yoyo),
      scrollTrigger: null,
      tweens: [{ ...draftTween, delay: 0, position: '0' }],
    };
    motionPreviewBus.dispatch({ type: 'previewDraft', timeline: draftTimeline });
  };

  const cancelPreview = () => {
    setPendingPreset(null);
    motionPreviewBus.dispatch({ type: 'stop' });
  };

  const applyPreset = (preset: GsapMotionPreset) => {
    const twId = `tw_${Math.random().toString(16).slice(2, 7)}`;
    const newTween = buildTweenFromPreset(preset, twId);

    const compatibleMain = timelines.find(
      (t) =>
        t.trigger === preset.trigger
        && (t.repeat ?? 0) === (preset.repeat ?? 0)
        && Boolean(t.yoyo) === Boolean(preset.yoyo)
        && Boolean(t.scrollTrigger?.scrub) === Boolean(preset.scrollTrigger?.scrub),
    );
    const needsDedicated = Boolean(
      preset.scrollTrigger?.scrub
      || preset.repeat === -1
      || preset.trigger !== 'load'
      || !compatibleMain,
    );

    let targetTlId: string;
    if (needsDedicated || !compatibleMain) {
      targetTlId = `tl_${preset.id}_${Math.random().toString(16).slice(2, 5)}`;
      const created: MotionTimeline = {
        id: targetTlId,
        name: preset.label,
        enabled: true,
        trigger: preset.trigger,
        matchMedia: 'all',
        respectReducedMotion: true,
        repeat: preset.repeat ?? 0,
        yoyo: Boolean(preset.yoyo),
        scrollTrigger:
          preset.trigger === 'scroll'
            ? {
                trigger: `[data-rgmx-id="${elementId}"]`,
                start: preset.scrollTrigger?.start ?? 'top 80%',
                end: preset.scrollTrigger?.end ?? 'bottom 20%',
                scrub: preset.scrollTrigger?.scrub ?? false,
                pin: preset.scrollTrigger?.pin ?? false,
                pinSpacing: true,
                toggleActions: 'play none none reverse',
                once: false,
                markers: false,
              }
            : null,
        tweens: [newTween],
      };
      setTimelines([...timelines, created]);
    } else {
      targetTlId = compatibleMain.id;
      setTimelines(
        timelines.map((t) => (t.id === compatibleMain.id ? { ...t, tweens: [...t.tweens, newTween] } : t)),
      );
    }

    setPendingPreset(null);
    setExpandedTweenId(twId);
    window.setTimeout(() => motionPreviewBus.dispatch({ type: 'previewTween', timelineId: targetTlId, tweenId: twId }), 30);
  };

  const updateTween = (tlId: string, tweenId: string, patch: Partial<GsapTweenConfig>) => {
    setTimelines(
      timelines.map((tl) =>
        tl.id !== tlId ? tl : { ...tl, tweens: tl.tweens.map((t) => (t.id === tweenId ? { ...t, ...patch } : t)) },
      ),
    );
  };

  const duplicateTween = (tlId: string, tw: GsapTweenConfig) => {
    const copyId = `tw_${Math.random().toString(16).slice(2, 7)}`;
    setTimelines(
      timelines.map((tl) => (tl.id !== tlId ? tl : { ...tl, tweens: [...tl.tweens, { ...tw, id: copyId }] })),
    );
    setExpandedTweenId(copyId);
  };

  const removeTween = (tlId: string, tweenId: string) => {
    motionPreviewBus.dispatch({ type: 'stop' });
    setTimelines(
      timelines
        .map((tl) => (tl.id !== tlId ? tl : { ...tl, tweens: tl.tweens.filter((t) => t.id !== tweenId) }))
        .filter((tl) => tl.tweens.length > 0 || tl.id === 'tl_main'),
    );
  };

  return (
    <div className="rgmx-mp">
      <div className="rgmx-mp__bar">
        <span className="rgmx-mp__title">GSAP Presets ({filteredPresets.length})</span>
        {timelines.length > 0 && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
            <button
              type="button"
              className="rgmx-ed-btn rgmx-ed-btn--primary"
              onClick={() => timelines[0] && motionPreviewBus.dispatch({ type: 'restart', timelineId: timelines[0].id })}
              title="Play Main Timeline on Canvas"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <PlayIcon width={11} height={11} aria-hidden /> Play
            </button>
            <button type="button" className="rgmx-ed-btn" onClick={() => motionPreviewBus.dispatch({ type: 'stop' })} title="Stop & reset Canvas preview" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <StopIcon width={11} height={11} aria-hidden /> Reset
            </button>
          </div>
        )}
      </div>

      <SearchInput
        value={query}
        onValueChange={setQuery}
        placeholder="Search presets (fade, split, scrub, clip)..."
      />

      <div className="rgmx-mp__cats" role="tablist" aria-label="Preset categories">
        {PRESET_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`rgmx-mp__cat ${category === c.id ? 'is-active' : ''}`}
            onClick={() => setCategory(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="rgmx-mp__grid">
        {filteredPresets.map((p) => {
          const isSelected = pendingPreset?.id === p.id;
          return (
            <button
              key={p.id}
              type="button"
              className={`rgmx-mp__card ${isSelected ? 'is-selected' : ''}`}
              onClick={() => previewPreset(p)}
              aria-pressed={isSelected}
              title={`Preview ${p.label} on Canvas (not applied yet)`}
            >
              <span className="rgmx-mp__card-name">{p.label}</span>
              <span className="rgmx-mp__card-badge">{p.badge}</span>
            </button>
          );
        })}
      </div>

      {pendingPreset && (
        <div className="rgmx-mp__pending" role="region" aria-label="Preset preview actions">
          <div className="rgmx-mp__pending-meta">
            <strong>{pendingPreset.label}</strong>
          </div>
          <div className="rgmx-mp__pending-actions">
            <button
              type="button"
              className="rgmx-ed-btn"
              onClick={() => previewPreset(pendingPreset)}
              title="Replay preview on Canvas"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <PlayIcon width={11} height={11} aria-hidden /> Replay
            </button>
            <button
              type="button"
              className="rgmx-ed-btn rgmx-ed-btn--primary"
              onClick={() => applyPreset(pendingPreset)}
              title="Apply this motion to the selected element"
            >
              Save &amp; Apply
            </button>
            <button
              type="button"
              className="rgmx-ed-btn"
              onClick={cancelPreview}
              title="Cancel preview"
            >
              ×
            </button>
          </div>
        </div>
      )}

      <div className="rgmx-mp__divider" />

      <div className="rgmx-mp__bar">
        <span className="rgmx-mp__title">Attached on #{elementId} ({attached.length})</span>
      </div>

      {attached.length === 0 ? (
        <p className="rgmx-ed-muted" style={{ padding: '4px 0 0', margin: 0 }}>
          Click any preset above to attach &amp; auto-preview live on Canvas.
        </p>
      ) : (
        <div className="rgmx-mp__list">
          {attached.map(({ tl, tw }) => {
            const isOpen = expandedTweenId === tw.id || attached.length === 1;
            const easeMeta = GSAP_EASINGS.find((e) => e.value === tw.ease) ?? GSAP_EASINGS[2];
            return (
              <div key={tw.id} className="rgmx-mp__item">
                <div className="rgmx-mp__item-head" onClick={() => setExpandedTweenId(isOpen ? null : tw.id)} role="button" tabIndex={0}>
                  <div className="rgmx-mp__item-info">
                    <span className="rgmx-mp__item-method">{tw.method}</span>
                    <strong>{tl.name}</strong>
                    <small>{tw.duration}s{tw.splitText && tw.splitText !== 'none' ? ` · ${tw.splitText}` : ''}</small>
                  </div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="rgmx-mt-play-mini"
                      onClick={() => motionPreviewBus.dispatch({ type: 'previewTween', timelineId: tl.id, tweenId: tw.id })}
                      title="Preview step on Canvas"
                      aria-label="Preview step"
                    >
                      <PlayIcon width={10} height={10} aria-hidden />
                    </button>
                    <button type="button" className="rgmx-ed-reset-btn" onClick={() => duplicateTween(tl.id, tw)} title="Duplicate" aria-label="Duplicate"><CopyIcon width={11} height={11} aria-hidden /></button>
                    <button type="button" className="rgmx-ed-reset-btn" onClick={() => removeTween(tl.id, tw.id)} title="Remove">×</button>
                  </div>
                </div>

                {isOpen && (
                  <div className="rgmx-mp__item-body">
                    <div className="rgmx-mp__row2">
                      <label className="rgmx-ed-ctrl">
                        <span>Method</span>
                        <select value={tw.method} onChange={(e) => updateTween(tl.id, tw.id, { method: e.target.value as GsapTweenConfig['method'] })}>
                          <option value="from">from</option>
                          <option value="to">to</option>
                          <option value="fromTo">fromTo</option>
                          <option value="set">set</option>
                        </select>
                      </label>
                      <label className="rgmx-ed-ctrl">
                        <span>SplitText</span>
                        <select value={tw.splitText ?? 'none'} onChange={(e) => updateTween(tl.id, tw.id, { splitText: e.target.value as GsapTweenConfig['splitText'] })}>
                          <option value="none">None</option>
                          <option value="chars">Chars</option>
                          <option value="words">Words</option>
                          <option value="lines">Lines</option>
                        </select>
                      </label>
                    </div>
                    <div className="rgmx-mp__row3">
                      <label className="rgmx-ed-ctrl">
                        <span>Dur (s)</span>
                        <input type="number" step={0.1} min={0} value={tw.duration} onChange={(e) => updateTween(tl.id, tw.id, { duration: Math.max(0, Number(e.target.value)) })} />
                      </label>
                      <label className="rgmx-ed-ctrl">
                        <span>Delay</span>
                        <input type="number" step={0.1} min={0} value={tw.delay} onChange={(e) => updateTween(tl.id, tw.id, { delay: Math.max(0, Number(e.target.value)) })} />
                      </label>
                      <label className="rgmx-ed-ctrl">
                        <span>Stagger</span>
                        <input type="number" step={0.02} min={0} value={tw.stagger} onChange={(e) => updateTween(tl.id, tw.id, { stagger: Math.max(0, Number(e.target.value)) })} />
                      </label>
                    </div>
                    <label className="rgmx-ed-ctrl">
                      <span>Easing</span>
                      <div className="rgmx-mt-ease-row">
                        <svg width="26" height="26" viewBox="0 0 24 24" className="rgmx-mt-ease-svg" aria-hidden="true">
                          <path d={easeMeta?.path ?? 'M2 22 L22 2'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                        <select value={tw.ease} onChange={(e) => updateTween(tl.id, tw.id, { ease: e.target.value })} style={{ flex: 1 }}>
                          {GSAP_EASINGS.map((ease) => <option key={ease.value} value={ease.value}>{ease.label}</option>)}
                        </select>
                      </div>
                    </label>
                    <div className="rgmx-mp__row3">
                      <label className="rgmx-ed-ctrl"><span>X</span><input type="number" placeholder="—" value={tw.x ?? ''} onChange={(e) => updateTween(tl.id, tw.id, { x: numOrUndef(e.target.value) })} /></label>
                      <label className="rgmx-ed-ctrl"><span>Y</span><input type="number" placeholder="—" value={tw.y ?? ''} onChange={(e) => updateTween(tl.id, tw.id, { y: numOrUndef(e.target.value) })} /></label>
                      <label className="rgmx-ed-ctrl"><span>Scale</span><input type="number" step={0.05} placeholder="—" value={tw.scale ?? ''} onChange={(e) => updateTween(tl.id, tw.id, { scale: numOrUndef(e.target.value) })} /></label>
                    </div>
                    <div className="rgmx-mp__row3">
                      <label className="rgmx-ed-ctrl"><span>Rotate</span><input type="number" placeholder="—" value={tw.rotation ?? ''} onChange={(e) => updateTween(tl.id, tw.id, { rotation: numOrUndef(e.target.value) })} /></label>
                      <label className="rgmx-ed-ctrl"><span>Opacity</span><input type="number" step={0.1} min={0} max={1} placeholder="—" value={tw.opacity ?? ''} onChange={(e) => updateTween(tl.id, tw.id, { opacity: numOrUndef(e.target.value) })} /></label>
                      <label className="rgmx-ed-ctrl"><span>Blur</span><input type="number" min={0} placeholder="—" value={tw.blur ?? ''} onChange={(e) => updateTween(tl.id, tw.id, { blur: numOrUndef(e.target.value) })} /></label>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
