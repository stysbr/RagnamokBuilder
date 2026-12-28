import type { MotionMatchMedia, MotionTimeline, MotionTriggerType, ScrollTriggerConfig } from '@shared/motion';

interface TimelineSettingsBarProps {
  timeline: MotionTimeline;
  onChange: (next: MotionTimeline) => void;
}

const DEFAULT_ST: ScrollTriggerConfig = {
  trigger: '',
  start: 'top 80%',
  end: 'bottom 20%',
  scrub: false,
  pin: false,
  pinSpacing: true,
  toggleActions: 'play none none reverse',
  once: false,
  markers: false,
};

export function TimelineSettingsBar({ timeline, onChange }: TimelineSettingsBarProps) {
  const st = timeline.scrollTrigger ?? DEFAULT_ST;

  const patchSt = (patch: Partial<ScrollTriggerConfig>) => {
    onChange({ ...timeline, scrollTrigger: { ...st, ...patch } });
  };

  const setTrigger = (trigger: MotionTriggerType) => {
    onChange({
      ...timeline,
      trigger,
      scrollTrigger: trigger === 'scroll' ? (timeline.scrollTrigger ?? { ...DEFAULT_ST, trigger: timeline.tweens[0]?.targetId ? `#${timeline.tweens[0].targetId}` : '' }) : timeline.scrollTrigger,
    });
  };

  const scrubVal = st.scrub === false ? 'false' : st.scrub === true ? 'true' : String(st.scrub);

  return (
    <div className="rgmx-mt-settings">
      <div className="rgmx-mt-settings__row">
        <label className="rgmx-mt-field">
          <span>Name</span>
          <input value={timeline.name} onChange={(e) => onChange({ ...timeline, name: e.target.value })} />
        </label>
        <label className="rgmx-mt-field">
          <span>Trigger</span>
          <select value={timeline.trigger} onChange={(e) => setTrigger(e.target.value as MotionTriggerType)}>
            <option value="load">Page Load</option>
            <option value="scroll">ScrollTrigger</option>
            <option value="click">Click Event</option>
            <option value="hover">Hover (Enter/Leave)</option>
          </select>
        </label>
        {(timeline.trigger === 'click' || timeline.trigger === 'hover') && (
          <label className="rgmx-mt-field">
            <span>Event Target Selector</span>
            <input
              className="rgmx-ed-mono"
              placeholder="#rgmx_id or .btn"
              value={timeline.triggerSelector ?? ''}
              onChange={(e) => onChange({ ...timeline, triggerSelector: e.target.value })}
            />
          </label>
        )}
        <label className="rgmx-mt-field">
          <span>MatchMedia</span>
          <select
            value={timeline.matchMedia ?? 'all'}
            onChange={(e) => onChange({ ...timeline, matchMedia: e.target.value as MotionMatchMedia })}
          >
            <option value="all">All Devices</option>
            <option value="desktop">Desktop Only</option>
            <option value="tablet">Tablet Only</option>
            <option value="mobile">Mobile Only</option>
          </select>
        </label>
        <label className="rgmx-mt-field rgmx-mt-field--sm">
          <span>Repeat</span>
          <input
            type="number"
            min={-1}
            value={timeline.repeat ?? 0}
            title="-1 for infinite loop"
            onChange={(e) => onChange({ ...timeline, repeat: Number(e.target.value) })}
          />
        </label>
        <label className="rgmx-mt-check">
          <input type="checkbox" checked={Boolean(timeline.yoyo)} onChange={(e) => onChange({ ...timeline, yoyo: e.target.checked })} />
          <span>Yoyo</span>
        </label>
        <label className="rgmx-mt-check">
          <input
            type="checkbox"
            checked={timeline.respectReducedMotion !== false}
            onChange={(e) => onChange({ ...timeline, respectReducedMotion: e.target.checked })}
          />
          <span>Reduced Motion</span>
        </label>
      </div>

      {timeline.trigger === 'scroll' && (
        <div className="rgmx-mt-settings__row rgmx-mt-settings__st">
          <label className="rgmx-mt-field">
            <span>ST Trigger</span>
            <input className="rgmx-ed-mono" placeholder="#rgmx_id" value={st.trigger} onChange={(e) => patchSt({ trigger: e.target.value })} />
          </label>
          <label className="rgmx-mt-field">
            <span>Start</span>
            <input className="rgmx-ed-mono" placeholder="top 80%" value={st.start} onChange={(e) => patchSt({ start: e.target.value })} />
          </label>
          <label className="rgmx-mt-field">
            <span>End</span>
            <input className="rgmx-ed-mono" placeholder="bottom 20%" value={st.end} onChange={(e) => patchSt({ end: e.target.value })} />
          </label>
          <label className="rgmx-mt-field">
            <span>Scrub</span>
            <select
              value={scrubVal}
              onChange={(e) => {
                const v = e.target.value;
                patchSt({ scrub: v === 'false' ? false : v === 'true' ? true : Number(v) });
              }}
            >
              <option value="false">Off</option>
              <option value="true">True (Instant)</option>
              <option value="0.5">Smooth 0.5s</option>
              <option value="1">Smooth 1s</option>
              <option value="2">Smooth 2s</option>
            </select>
          </label>
          <label className="rgmx-mt-field">
            <span>Toggle Actions</span>
            <input
              className="rgmx-ed-mono"
              placeholder="play none none reverse"
              value={st.toggleActions ?? 'play none none reverse'}
              onChange={(e) => patchSt({ toggleActions: e.target.value })}
            />
          </label>
          <label className="rgmx-mt-check">
            <input type="checkbox" checked={st.pin} onChange={(e) => patchSt({ pin: e.target.checked })} />
            <span>Pin</span>
          </label>
          <label className="rgmx-mt-check">
            <input type="checkbox" checked={Boolean(st.once)} onChange={(e) => patchSt({ once: e.target.checked })} />
            <span>Once</span>
          </label>
          <label className="rgmx-mt-check">
            <input type="checkbox" checked={st.markers} onChange={(e) => patchSt({ markers: e.target.checked })} />
            <span>Markers</span>
          </label>
        </div>
      )}
    </div>
  );
}
