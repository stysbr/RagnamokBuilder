import type { ActiveScopeKind } from '@shared/styleTarget';
import { hasValue } from '@shared/styleTarget';
import { AccordionGroup } from './AccordionGroup';
import { PropertyField } from './PropertyField';
import { SpacingBoxControl, type SpacingBoxValue } from './SpacingBoxControl';
import { ColorTokenInput } from './ColorTokenInput';
import { CSS_VARS_DATALIST_ID } from './CssVarDatalist';
import { UnitValueInput } from './UnitValueInput';

interface StyleGroupProps {
  read: (key: string) => unknown;
  scope: ActiveScopeKind;
  forceOpen?: boolean;
  onPatch: (patch: Record<string, unknown>) => void;
  onReset: (keys: string[]) => void;
}

const BORDER_KEYS = ['_border', '_borderWidth', '_borderStyle', '_borderColor', '_borderRadius', '_borderRadiusBox', '_boxShadow'];
const TRANSFORM_KEYS = ['_transform', '_filter', '_backdropFilter', '_mixBlendMode', '_transition', '_cursor'];
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const box = (v: unknown) => (v && typeof v === 'object' ? (v as SpacingBoxValue) : undefined);

export function BorderShadowControlGroup({ read, scope, forceOpen = false, onPatch, onReset }: StyleGroupProps) {
  const hasAny = BORDER_KEYS.some((k) => hasValue(read(k)));

  return (
    <AccordionGroup title="Border & Shadow" forceOpen={forceOpen} hasActive={hasAny} scope={scope} onResetGroup={() => onReset(BORDER_KEYS)}>
      <SpacingBoxControl
        label="Border Width"
        varFilter="borderWidth"
        value={box(read('_borderWidth'))}
        scope={scope}
        onChange={(next) => onPatch({ _borderWidth: next })}
        onReset={() => onReset(['_borderWidth'])}
      />
      <PropertyField label="Style" modified={hasValue(read('_borderStyle'))} scope={scope} onReset={() => onReset(['_borderStyle'])}>
        <select value={str(read('_borderStyle'))} onChange={(e) => onPatch({ _borderStyle: e.target.value })}>
          <option value="">Default</option>
          <option value="solid">solid</option>
          <option value="dashed">dashed</option>
          <option value="dotted">dotted</option>
          <option value="double">double</option>
          <option value="none">none</option>
        </select>
      </PropertyField>
      <PropertyField label="Border Color" modified={hasValue(read('_borderColor'))} scope={scope} onReset={() => onReset(['_borderColor'])}>
        <ColorTokenInput value={str(read('_borderColor'))} placeholder="var(--rgmx-border)" onChange={(v) => onPatch({ _borderColor: v })} />
      </PropertyField>
      <PropertyField label="Shorthand Border" modified={hasValue(read('_border'))} scope={scope} onReset={() => onReset(['_border'])}>
        <input list={CSS_VARS_DATALIST_ID} value={str(read('_border'))} placeholder="1px solid var(--rgmx-border)" onChange={(e) => onPatch({ _border: e.target.value })} />
      </PropertyField>
      <SpacingBoxControl
        label="Border Radius"
        varFilter="radius"
        value={box(read('_borderRadiusBox'))}
        sideLabels={['Top Left', 'Top Right', 'Bottom Right', 'Bottom Left']}
        scope={scope}
        onChange={(next) => onPatch({ _borderRadiusBox: next })}
        onReset={() => onReset(['_borderRadiusBox'])}
      />
      <PropertyField label="Shorthand Radius" modified={hasValue(read('_borderRadius'))} scope={scope} onReset={() => onReset(['_borderRadius'])}>
        <UnitValueInput varFilter="radius" value={str(read('_borderRadius'))} placeholder="12px" onChange={(v) => onPatch({ _borderRadius: v })} />
      </PropertyField>
      <PropertyField label="Box Shadow" modified={hasValue(read('_boxShadow'))} scope={scope} onReset={() => onReset(['_boxShadow'])}>
        <input list={CSS_VARS_DATALIST_ID} value={str(read('_boxShadow'))} placeholder="0 12px 30px rgba(0,0,0,.25)" onChange={(e) => onPatch({ _boxShadow: e.target.value })} />
      </PropertyField>
    </AccordionGroup>
  );
}

export function TransformFilterControlGroup({ read, scope, forceOpen = false, onPatch, onReset }: StyleGroupProps) {
  const hasAny = TRANSFORM_KEYS.some((k) => hasValue(read(k)));

  return (
    <AccordionGroup title="Transform, Filter & Effects" forceOpen={forceOpen} hasActive={hasAny} scope={scope} onResetGroup={() => onReset(TRANSFORM_KEYS)}>
      <PropertyField label="Transform" modified={hasValue(read('_transform'))} scope={scope} onReset={() => onReset(['_transform'])}>
        <input value={str(read('_transform'))} placeholder="translateY(-4px) scale(1.02)" onChange={(e) => onPatch({ _transform: e.target.value })} />
      </PropertyField>
      <PropertyField label="Filter" modified={hasValue(read('_filter'))} scope={scope} onReset={() => onReset(['_filter'])}>
        <input value={str(read('_filter'))} placeholder="blur(4px) brightness(1.05)" onChange={(e) => onPatch({ _filter: e.target.value })} />
      </PropertyField>
      <PropertyField label="Backdrop Filter" modified={hasValue(read('_backdropFilter'))} scope={scope} onReset={() => onReset(['_backdropFilter'])}>
        <input value={str(read('_backdropFilter'))} placeholder="blur(12px) saturate(1.4)" onChange={(e) => onPatch({ _backdropFilter: e.target.value })} />
      </PropertyField>
      <div className="rgmx-ed-row">
        <PropertyField label="Mix Blend Mode" modified={hasValue(read('_mixBlendMode'))} scope={scope} onReset={() => onReset(['_mixBlendMode'])}>
          <select value={str(read('_mixBlendMode'))} onChange={(e) => onPatch({ _mixBlendMode: e.target.value })}>
            <option value="">normal</option>
            <option value="multiply">multiply</option>
            <option value="screen">screen</option>
            <option value="overlay">overlay</option>
            <option value="darken">darken</option>
            <option value="lighten">lighten</option>
            <option value="difference">difference</option>
          </select>
        </PropertyField>
        <PropertyField label="Cursor" modified={hasValue(read('_cursor'))} scope={scope} onReset={() => onReset(['_cursor'])}>
          <select value={str(read('_cursor'))} onChange={(e) => onPatch({ _cursor: e.target.value })}>
            <option value="">Default</option>
            <option value="pointer">pointer</option>
            <option value="grab">grab</option>
            <option value="text">text</option>
            <option value="move">move</option>
            <option value="not-allowed">not-allowed</option>
            <option value="zoom-in">zoom-in</option>
            <option value="crosshair">crosshair</option>
          </select>
        </PropertyField>
      </div>
      <PropertyField label="Transition" modified={hasValue(read('_transition'))} scope={scope} onReset={() => onReset(['_transition'])}>
        <input value={str(read('_transition'))} placeholder="all .2s ease" onChange={(e) => onPatch({ _transition: e.target.value })} />
      </PropertyField>
    </AccordionGroup>
  );
}
