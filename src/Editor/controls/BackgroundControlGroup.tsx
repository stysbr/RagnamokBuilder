import { useState } from 'react';
import type { ActiveScopeKind } from '@shared/styleTarget';
import { hasValue } from '@shared/styleTarget';
import { AccordionGroup } from './AccordionGroup';
import { PropertyField } from './PropertyField';
import { ColorTokenInput } from './ColorTokenInput';

interface StyleGroupProps {
  read: (key: string) => unknown;
  scope: ActiveScopeKind;
  forceOpen?: boolean;
  onPatch: (patch: Record<string, unknown>) => void;
  onReset: (keys: string[]) => void;
}

const BG_KEYS = [
  '_backgroundColor',
  '_backgroundOverlay',
  '_backgroundImage',
  '_backgroundSize',
  '_backgroundPosition',
  '_backgroundRepeat',
];
const str = (v: unknown) => (typeof v === 'string' ? v : '');

export function BackgroundControlGroup({ read, scope, forceOpen = false, onPatch, onReset }: StyleGroupProps) {
  const hasAny = BG_KEYS.some((k) => hasValue(read(k)));
  const [gradOpen, setGradOpen] = useState(false);
  const [gradType, setGradType] = useState<'linear' | 'radial'>('linear');
  const [gradAngle, setGradAngle] = useState('135');
  const [gradFrom, setGradFrom] = useState('#39ff66');
  const [gradTo, setGradTo] = useState('#0f172a');

  const applyGradient = () => {
    const css =
      gradType === 'linear'
        ? `linear-gradient(${gradAngle}deg, ${gradFrom}, ${gradTo})`
        : `radial-gradient(circle at center, ${gradFrom}, ${gradTo})`;
    onPatch({ _backgroundImage: css });
  };

  return (
    <AccordionGroup title="Background" forceOpen={forceOpen} hasActive={hasAny} scope={scope} onResetGroup={() => onReset(BG_KEYS)}>
      <PropertyField label="Background Color" modified={hasValue(read('_backgroundColor'))} scope={scope} onReset={() => onReset(['_backgroundColor'])}>
        <ColorTokenInput value={str(read('_backgroundColor'))} placeholder="var(--rgmx-surface)" onChange={(v) => onPatch({ _backgroundColor: v })} />
      </PropertyField>

      <PropertyField label="Overlay Color" modified={hasValue(read('_backgroundOverlay'))} scope={scope} onReset={() => onReset(['_backgroundOverlay'])}>
        <ColorTokenInput value={str(read('_backgroundOverlay'))} placeholder="rgba(0,0,0,0.45)" onChange={(v) => onPatch({ _backgroundOverlay: v })} />
      </PropertyField>

      <PropertyField label="Image / Gradient" modified={hasValue(read('_backgroundImage'))} scope={scope} onReset={() => onReset(['_backgroundImage'])}>
        <div className="rgmx-ed-row">
          <input value={str(read('_backgroundImage'))} placeholder="linear-gradient(...) or url(...)" onChange={(e) => onPatch({ _backgroundImage: e.target.value })} />
          <button
            type="button"
            className={`rgmx-ed-btn ${gradOpen ? 'rgmx-ed-btn--active' : ''}`}
            onClick={() => setGradOpen((v) => !v)}
            title="Toggle Gradient Builder"
            style={{ flexShrink: 0 }}
          >
            Grad
          </button>
        </div>
      </PropertyField>

      {gradOpen && (
        <div className="rgmx-ed-section-box" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="rgmx-ed-row">
            <select value={gradType} onChange={(e) => setGradType(e.target.value === 'radial' ? 'radial' : 'linear')}>
              <option value="linear">Linear</option>
              <option value="radial">Radial</option>
            </select>
            {gradType === 'linear' && (
              <input type="number" value={gradAngle} onChange={(e) => setGradAngle(e.target.value)} placeholder="135" title="Angle (deg)" />
            )}
          </div>
          <div className="rgmx-ed-row">
            <input type="color" value={/^#[0-9a-f]{6}$/i.test(gradFrom) ? gradFrom : '#39ff66'} onChange={(e) => setGradFrom(e.target.value)} className="rgmx-ed-color-swatch" />
            <input value={gradFrom} onChange={(e) => setGradFrom(e.target.value)} className="rgmx-ed-mono" />
            <input type="color" value={/^#[0-9a-f]{6}$/i.test(gradTo) ? gradTo : '#0f172a'} onChange={(e) => setGradTo(e.target.value)} className="rgmx-ed-color-swatch" />
            <input value={gradTo} onChange={(e) => setGradTo(e.target.value)} className="rgmx-ed-mono" />
          </div>
          <div
            style={{
              height: 18,
              borderRadius: 4,
              border: '1px solid var(--rgmx-ui-border)',
              background:
                gradType === 'linear'
                  ? `linear-gradient(${gradAngle}deg, ${gradFrom}, ${gradTo})`
                  : `radial-gradient(circle at center, ${gradFrom}, ${gradTo})`,
            }}
          />
          <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={applyGradient}>
            Apply Gradient
          </button>
        </div>
      )}

      <div className="rgmx-ed-row">
        <PropertyField label="Size" modified={hasValue(read('_backgroundSize'))} scope={scope} onReset={() => onReset(['_backgroundSize'])}>
          <select value={str(read('_backgroundSize'))} onChange={(e) => onPatch({ _backgroundSize: e.target.value })}>
            <option value="">Default</option>
            <option value="cover">cover</option>
            <option value="contain">contain</option>
            <option value="auto">auto</option>
          </select>
        </PropertyField>
        <PropertyField label="Repeat" modified={hasValue(read('_backgroundRepeat'))} scope={scope} onReset={() => onReset(['_backgroundRepeat'])}>
          <select value={str(read('_backgroundRepeat'))} onChange={(e) => onPatch({ _backgroundRepeat: e.target.value })}>
            <option value="">Default</option>
            <option value="no-repeat">no-repeat</option>
            <option value="repeat">repeat</option>
          </select>
        </PropertyField>
      </div>
      <PropertyField label="Position" modified={hasValue(read('_backgroundPosition'))} scope={scope} onReset={() => onReset(['_backgroundPosition'])}>
        <input value={str(read('_backgroundPosition'))} placeholder="center center" onChange={(e) => onPatch({ _backgroundPosition: e.target.value })} />
      </PropertyField>
    </AccordionGroup>
  );
}
