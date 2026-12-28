import type { ReactNode } from 'react';
import { CopyIcon, Cross2Icon, PlayIcon, ResetIcon } from '@radix-ui/react-icons';
import { GSAP_EASINGS, type GsapTweenConfig } from '@shared/motion';

interface TweenDetailDrawerProps {
  tween: GsapTweenConfig;
  baseline: GsapTweenConfig | null;
  isModified: boolean;
  onRevert: () => void;
  onChange: (patch: Partial<GsapTweenConfig>) => void;
  onPreview: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

const numOrUndef = (raw: string): number | undefined => {
  if (raw.trim() === '') return undefined;
  const n = Number(raw);
  return Number.isNaN(n) ? undefined : n;
};

const normVal = (v: unknown): unknown => (v === undefined || v === null || v === '' ? '' : v);

function MotionField({
  label,
  changed,
  onReset,
  children,
}: {
  label: string;
  changed: boolean;
  onReset: () => void;
  children: ReactNode;
}) {
  return (
    <div className={`rgmx-mt-field ${changed ? 'is-changed' : ''}`}>
      <div className="rgmx-mt-field__head">
        <span>{label}</span>
        {changed && (
          <button
            type="button"
            className="rgmx-mt-field-reset"
            onClick={onReset}
            title={`Reset ${label} to previous value`}
            aria-label={`Reset ${label}`}
          >
            <ResetIcon width={11} height={11} aria-hidden />
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

export function TweenDetailDrawer({
  tween,
  baseline,
  isModified,
  onRevert,
  onChange,
  onPreview,
  onDuplicate,
  onDelete,
}: TweenDetailDrawerProps) {
  const activeEase = GSAP_EASINGS.find((e) => e.value === tween.ease) ?? GSAP_EASINGS[2];

  const isDiff = <K extends keyof GsapTweenConfig>(key: K): boolean =>
    baseline !== null && normVal(tween[key]) !== normVal(baseline[key]);

  const resetKey = <K extends keyof GsapTweenConfig>(key: K) => {
    if (!baseline) return;
    onChange({ [key]: baseline[key] } as Partial<GsapTweenConfig>);
  };

  type FromKey = keyof NonNullable<GsapTweenConfig['fromVars']>;
  const isFromDiff = (key: FromKey): boolean =>
    baseline !== null && normVal(tween.fromVars?.[key]) !== normVal(baseline.fromVars?.[key]);

  const resetFromKey = (key: FromKey) => {
    if (!baseline) return;
    onChange({ fromVars: { ...(tween.fromVars ?? {}), [key]: baseline.fromVars?.[key] } });
  };

  const skewChanged = isDiff('skewX') || isDiff('skewY');

  return (
    <div className="rgmx-mt-drawer">
      <div className="rgmx-mt-drawer__head">
        <div className="rgmx-mt-drawer__title">
          <strong>{tween.selector?.trim() || `#${tween.targetId}`}</strong>
          <span className="rgmx-mt-pill">{tween.method}</span>
        </div>
        <div className="rgmx-mt-drawer__actions">
          <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={onPreview} title="Preview this step live on Canvas" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <PlayIcon width={11} height={11} aria-hidden /> Preview
          </button>
          <button
            type="button"
            className={`rgmx-ed-btn ${isModified ? 'rgmx-mt-revert-btn is-dirty' : ''}`}
            onClick={onRevert}
            disabled={!isModified}
            title={isModified ? 'Reset all changes in this step to previous values' : 'No changes yet'}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <ResetIcon width={11} height={11} aria-hidden /> Reset
          </button>
          <button type="button" className="rgmx-ed-btn" onClick={onDuplicate} title="Duplicate step" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <CopyIcon width={11} height={11} aria-hidden /> Duplicate
          </button>
          <button type="button" className="rgmx-ed-btn rgmx-ed-btn--danger" onClick={onDelete} title="Delete step" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Cross2Icon width={11} height={11} aria-hidden /> Delete
          </button>
        </div>
      </div>

      <div className="rgmx-mt-drawer__section">
        <span className="rgmx-mt-section-label">Target &amp; Timing</span>
        <div className="rgmx-mt-drawer__grid">
          <MotionField label="Target ID" changed={isDiff('targetId')} onReset={() => resetKey('targetId')}>
            <input className="rgmx-ed-mono" value={tween.targetId} onChange={(e) => onChange({ targetId: e.target.value })} />
          </MotionField>
          <MotionField label="Selector (opt.)" changed={isDiff('selector')} onReset={() => resetKey('selector')}>
            <input
              className="rgmx-ed-mono"
              placeholder=".card, #id > *"
              value={tween.selector ?? ''}
              onChange={(e) => onChange({ selector: e.target.value })}
            />
          </MotionField>
          <MotionField label="Method" changed={isDiff('method')} onReset={() => resetKey('method')}>
            <select value={tween.method} onChange={(e) => onChange({ method: e.target.value as GsapTweenConfig['method'] })}>
              <option value="from">from</option>
              <option value="to">to</option>
              <option value="fromTo">fromTo</option>
              <option value="set">set (instant)</option>
            </select>
          </MotionField>
          <MotionField
            label="SplitText"
            changed={baseline !== null && (tween.splitText ?? 'none') !== (baseline.splitText ?? 'none')}
            onReset={() => resetKey('splitText')}
          >
            <select value={tween.splitText ?? 'none'} onChange={(e) => onChange({ splitText: e.target.value as GsapTweenConfig['splitText'] })}>
              <option value="none">None</option>
              <option value="chars">Characters</option>
              <option value="words">Words</option>
              <option value="lines">Lines</option>
            </select>
          </MotionField>
          <MotionField label="Duration (s)" changed={isDiff('duration')} onReset={() => resetKey('duration')}>
            <input
              type="number"
              step={0.1}
              min={0}
              value={tween.duration}
              onChange={(e) => onChange({ duration: Math.max(0, Number(e.target.value)) })}
            />
          </MotionField>
          <MotionField label="Delay (s)" changed={isDiff('delay')} onReset={() => resetKey('delay')}>
            <input
              type="number"
              step={0.1}
              min={0}
              value={tween.delay}
              onChange={(e) => onChange({ delay: Math.max(0, Number(e.target.value)) })}
            />
          </MotionField>
          <MotionField label="Position" changed={isDiff('position')} onReset={() => resetKey('position')}>
            <input
              className="rgmx-ed-mono"
              placeholder="auto (<, -=0.3)"
              value={tween.position ?? ''}
              onChange={(e) => onChange({ position: e.target.value })}
            />
          </MotionField>
          <MotionField label="Easing" changed={isDiff('ease')} onReset={() => resetKey('ease')}>
            <div className="rgmx-mt-ease-row">
              <svg width="24" height="24" viewBox="0 0 24 24" className="rgmx-mt-ease-svg" aria-hidden="true">
                <path d={activeEase?.path ?? 'M2 22 L22 2'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <select value={tween.ease} onChange={(e) => onChange({ ease: e.target.value })}>
                {GSAP_EASINGS.map((ease) => (
                  <option key={ease.value} value={ease.value}>{ease.label}</option>
                ))}
              </select>
            </div>
          </MotionField>
          <MotionField label="Stagger (s)" changed={isDiff('stagger')} onReset={() => resetKey('stagger')}>
            <input
              type="number"
              step={0.05}
              min={0}
              value={tween.stagger}
              onChange={(e) => onChange({ stagger: Math.max(0, Number(e.target.value)) })}
            />
          </MotionField>
          <MotionField
            label="Stagger From"
            changed={baseline !== null && (tween.staggerFrom ?? 'start') !== (baseline.staggerFrom ?? 'start')}
            onReset={() => resetKey('staggerFrom')}
          >
            <select
              value={tween.staggerFrom ?? 'start'}
              onChange={(e) => onChange({ staggerFrom: e.target.value as GsapTweenConfig['staggerFrom'] })}
            >
              <option value="start">start</option>
              <option value="center">center</option>
              <option value="edges">edges</option>
              <option value="random">random</option>
            </select>
          </MotionField>
        </div>
      </div>

      <div className="rgmx-mt-drawer__section">
        <span className="rgmx-mt-section-label">Transform &amp; Visual</span>
        <div className="rgmx-mt-drawer__grid">
          <MotionField label="Opacity" changed={isDiff('opacity')} onReset={() => resetKey('opacity')}>
            <input type="number" step={0.1} min={0} max={1} placeholder="—" value={tween.opacity ?? ''} onChange={(e) => onChange({ opacity: numOrUndef(e.target.value) })} />
          </MotionField>
          <MotionField label="X (px)" changed={isDiff('x')} onReset={() => resetKey('x')}>
            <input type="number" placeholder="—" value={tween.x ?? ''} onChange={(e) => onChange({ x: numOrUndef(e.target.value) })} />
          </MotionField>
          <MotionField label="Y (px)" changed={isDiff('y')} onReset={() => resetKey('y')}>
            <input type="number" placeholder="—" value={tween.y ?? ''} onChange={(e) => onChange({ y: numOrUndef(e.target.value) })} />
          </MotionField>
          <MotionField label="Scale" changed={isDiff('scale')} onReset={() => resetKey('scale')}>
            <input type="number" step={0.05} placeholder="—" value={tween.scale ?? ''} onChange={(e) => onChange({ scale: numOrUndef(e.target.value) })} />
          </MotionField>
          <MotionField label="Rotation (deg)" changed={isDiff('rotation')} onReset={() => resetKey('rotation')}>
            <input type="number" placeholder="—" value={tween.rotation ?? ''} onChange={(e) => onChange({ rotation: numOrUndef(e.target.value) })} />
          </MotionField>
          <MotionField label="Blur (px)" changed={isDiff('blur')} onReset={() => resetKey('blur')}>
            <input type="number" min={0} placeholder="—" value={tween.blur ?? ''} onChange={(e) => onChange({ blur: numOrUndef(e.target.value) })} />
          </MotionField>
          <MotionField
            label="Skew X / Y"
            changed={skewChanged}
            onReset={() => baseline && onChange({ skewX: baseline.skewX, skewY: baseline.skewY })}
          >
            <div className="rgmx-ed-row">
              <input type="number" placeholder="X" value={tween.skewX ?? ''} onChange={(e) => onChange({ skewX: numOrUndef(e.target.value) })} />
              <input type="number" placeholder="Y" value={tween.skewY ?? ''} onChange={(e) => onChange({ skewY: numOrUndef(e.target.value) })} />
            </div>
          </MotionField>
          <MotionField label="Origin" changed={isDiff('transformOrigin')} onReset={() => resetKey('transformOrigin')}>
            <input placeholder="center center" value={tween.transformOrigin ?? ''} onChange={(e) => onChange({ transformOrigin: e.target.value })} />
          </MotionField>
          <MotionField label="Background" changed={isDiff('backgroundColor')} onReset={() => resetKey('backgroundColor')}>
            <input placeholder="#2563eb" value={tween.backgroundColor ?? ''} onChange={(e) => onChange({ backgroundColor: e.target.value })} />
          </MotionField>
          <MotionField label="Clip Path" changed={isDiff('clipPath')} onReset={() => resetKey('clipPath')}>
            <input className="rgmx-ed-mono" placeholder="inset(0% 0% 100% 0%)" value={tween.clipPath ?? ''} onChange={(e) => onChange({ clipPath: e.target.value })} />
          </MotionField>
        </div>
      </div>

      {tween.method === 'fromTo' && (
        <div className="rgmx-mt-drawer__section">
          <span className="rgmx-mt-section-label">From Values (fromTo)</span>
          <div className="rgmx-mt-drawer__grid">
            <MotionField label="From Opacity" changed={isFromDiff('opacity')} onReset={() => resetFromKey('opacity')}>
              <input
                type="number"
                step={0.1}
                min={0}
                max={1}
                placeholder="—"
                value={tween.fromVars?.opacity ?? ''}
                onChange={(e) => onChange({ fromVars: { ...(tween.fromVars ?? {}), opacity: numOrUndef(e.target.value) } })}
              />
            </MotionField>
            <MotionField label="From X (px)" changed={isFromDiff('x')} onReset={() => resetFromKey('x')}>
              <input
                type="number"
                placeholder="—"
                value={tween.fromVars?.x ?? ''}
                onChange={(e) => onChange({ fromVars: { ...(tween.fromVars ?? {}), x: numOrUndef(e.target.value) } })}
              />
            </MotionField>
            <MotionField label="From Y (px)" changed={isFromDiff('y')} onReset={() => resetFromKey('y')}>
              <input
                type="number"
                placeholder="—"
                value={tween.fromVars?.y ?? ''}
                onChange={(e) => onChange({ fromVars: { ...(tween.fromVars ?? {}), y: numOrUndef(e.target.value) } })}
              />
            </MotionField>
            <MotionField label="From Scale" changed={isFromDiff('scale')} onReset={() => resetFromKey('scale')}>
              <input
                type="number"
                step={0.05}
                placeholder="—"
                value={tween.fromVars?.scale ?? ''}
                onChange={(e) => onChange({ fromVars: { ...(tween.fromVars ?? {}), scale: numOrUndef(e.target.value) } })}
              />
            </MotionField>
            <MotionField label="From Rotation" changed={isFromDiff('rotation')} onReset={() => resetFromKey('rotation')}>
              <input
                type="number"
                placeholder="—"
                value={tween.fromVars?.rotation ?? ''}
                onChange={(e) => onChange({ fromVars: { ...(tween.fromVars ?? {}), rotation: numOrUndef(e.target.value) } })}
              />
            </MotionField>
            <MotionField label="From Blur (px)" changed={isFromDiff('blur')} onReset={() => resetFromKey('blur')}>
              <input
                type="number"
                min={0}
                placeholder="—"
                value={tween.fromVars?.blur ?? ''}
                onChange={(e) => onChange({ fromVars: { ...(tween.fromVars ?? {}), blur: numOrUndef(e.target.value) } })}
              />
            </MotionField>
          </div>
        </div>
      )}
    </div>
  );
}
