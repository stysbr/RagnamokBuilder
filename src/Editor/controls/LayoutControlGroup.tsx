import {
  AlignBottomIcon,
  AlignCenterHorizontallyIcon,
  AlignCenterVerticallyIcon,
  AlignLeftIcon,
  AlignRightIcon,
  AlignTopIcon,
  SpaceBetweenHorizontallyIcon,
  StretchVerticallyIcon,
} from '@radix-ui/react-icons';
import type { ActiveScopeKind } from '@shared/styleTarget';
import { hasValue } from '@shared/styleTarget';
import { AccordionGroup } from './AccordionGroup';
import { PropertyField } from './PropertyField';
import { IconButtonGroup } from './IconButtonGroup';
import { SpacingBoxControl, type SpacingBoxValue } from './SpacingBoxControl';
import { CssGridVisualBuilder } from './CssGridVisualBuilder';
import { UnitValueInput } from './UnitValueInput';

interface LayoutControlGroupProps {
  read: (key: string) => unknown;
  readEffective?: (key: string) => unknown;
  parentIsGrid?: boolean;
  scope: ActiveScopeKind;
  forceOpen?: boolean;
  showGridOverlay: boolean;
  onPatch: (patch: Record<string, unknown>) => void;
  onReset: (keys: string[]) => void;
  onToggleGridOverlay: (show: boolean) => void;
}

const LAYOUT_KEYS = [
  '_display', '_direction', '_flexWrap', '_justifyContent', '_alignItems', '_justifyItems',
  '_alignSelf', '_alignContent', '_gap', '_rowGap', '_columnGap', '_gridTemplateColumns',
  '_gridTemplateRows', '_gridAutoFlow', '_gridColumn', '_gridRow', '_padding', '_margin',
  '_width', '_minWidth', '_maxWidth', '_height', '_minHeight', '_maxHeight',
  '_position', '_top', '_right', '_bottom', '_left', '_zIndex', '_overflow', '_opacity',
];

const str = (v: unknown) => (typeof v === 'string' ? v : '');

export function LayoutControlGroup({
  read,
  readEffective,
  parentIsGrid = false,
  scope,
  forceOpen = false,
  showGridOverlay,
  onPatch,
  onReset,
  onToggleGridOverlay,
}: LayoutControlGroupProps) {
  const effective = readEffective ?? read;
  const display = str(read('_display'));
  const effectiveDisplay = str(effective('_display'));
  const direction = str(read('_direction'));
  const justify = str(read('_justifyContent'));
  const align = str(read('_alignItems'));
  const position = str(read('_position'));
  const effectivePosition = str(effective('_position'));
  const hasAny = LAYOUT_KEYS.some((k) => hasValue(read(k)));

  const togglePatch = (key: string, v: string) => {
    if (v === '') {
      onReset([key]);
    } else {
      onPatch({ [key]: v });
    }
  };

  return (
    <AccordionGroup title="Layout & Spacing" defaultOpen forceOpen={forceOpen} hasActive={hasAny} scope={scope} onResetGroup={() => onReset(LAYOUT_KEYS)}>
      <SpacingBoxControl label="Padding" varFilter="padding" value={read('_padding') as SpacingBoxValue | undefined} scope={scope} onChange={(v) => onPatch({ _padding: v })} onReset={() => onReset(['_padding'])} />
      <SpacingBoxControl label="Margin" varFilter="margin" value={read('_margin') as SpacingBoxValue | undefined} scope={scope} onChange={(v) => onPatch({ _margin: v })} onReset={() => onReset(['_margin'])} />

      <PropertyField label="Display" modified={hasValue(display)} scope={scope} onReset={() => onReset(['_display'])}>
        <select value={display} onChange={(e) => togglePatch('_display', e.target.value)}>
          <option value="">{effectiveDisplay ? `Inherit (${effectiveDisplay})` : 'Default'}</option>
          <option value="flex">flex</option>
          <option value="grid">grid</option>
          <option value="block">block</option>
          <option value="inline-flex">inline-flex</option>
          <option value="none">none</option>
        </select>
      </PropertyField>

      {(effectiveDisplay === 'flex' || effectiveDisplay === 'inline-flex') && (
        <>
          <PropertyField label="Direction (H / V)" modified={hasValue(direction)} scope={scope} onReset={() => onReset(['_direction'])}>
            <IconButtonGroup
              value={direction}
              onChange={(v) => togglePatch('_direction', v)}
              options={[
                { value: 'row', title: 'Horizontal (row)', icon: '→' },
                { value: 'column', title: 'Vertical (column)', icon: '↓' },
                { value: 'row-reverse', title: 'Row Reverse', icon: '←' },
                { value: 'column-reverse', title: 'Column Reverse', icon: '↑' },
              ]}
            />
          </PropertyField>
          <PropertyField label="Justify Content" modified={hasValue(justify)} scope={scope} onReset={() => onReset(['_justifyContent'])}>
            <IconButtonGroup
              value={justify}
              onChange={(v) => togglePatch('_justifyContent', v)}
              options={[
                { value: 'flex-start', title: 'Start', icon: <AlignLeftIcon width={13} height={13} aria-hidden /> },
                { value: 'center', title: 'Center', icon: <AlignCenterHorizontallyIcon width={13} height={13} aria-hidden /> },
                { value: 'flex-end', title: 'End', icon: <AlignRightIcon width={13} height={13} aria-hidden /> },
                { value: 'space-between', title: 'Space Between', icon: <SpaceBetweenHorizontallyIcon width={13} height={13} aria-hidden /> },
              ]}
            />
          </PropertyField>
          <PropertyField label="Align Items" modified={hasValue(align)} scope={scope} onReset={() => onReset(['_alignItems'])}>
            <IconButtonGroup
              value={align}
              onChange={(v) => togglePatch('_alignItems', v)}
              options={[
                { value: 'flex-start', title: 'Start', icon: <AlignTopIcon width={13} height={13} aria-hidden /> },
                { value: 'center', title: 'Center', icon: <AlignCenterVerticallyIcon width={13} height={13} aria-hidden /> },
                { value: 'flex-end', title: 'End', icon: <AlignBottomIcon width={13} height={13} aria-hidden /> },
                { value: 'stretch', title: 'Stretch', icon: <StretchVerticallyIcon width={13} height={13} aria-hidden /> },
              ]}
            />
          </PropertyField>
          <div className="rgmx-ed-row">
            <PropertyField label="Flex Wrap" modified={hasValue(read('_flexWrap'))} scope={scope} onReset={() => onReset(['_flexWrap'])}>
              <select value={str(read('_flexWrap'))} onChange={(e) => togglePatch('_flexWrap', e.target.value)}>
                <option value="">Default</option>
                <option value="nowrap">nowrap</option>
                <option value="wrap">wrap</option>
              </select>
            </PropertyField>
            <PropertyField label="Align Content" modified={hasValue(read('_alignContent'))} scope={scope} onReset={() => onReset(['_alignContent'])}>
              <select value={str(read('_alignContent'))} onChange={(e) => togglePatch('_alignContent', e.target.value)}>
                <option value="">Default</option>
                <option value="flex-start">flex-start</option>
                <option value="center">center</option>
                <option value="flex-end">flex-end</option>
                <option value="space-between">space-between</option>
                <option value="stretch">stretch</option>
              </select>
            </PropertyField>
          </div>
        </>
      )}

      {effectiveDisplay === 'grid' && (
        <>
          <CssGridVisualBuilder
            columns={str(read('_gridTemplateColumns'))}
            rows={str(read('_gridTemplateRows'))}
            autoFlow={str(read('_gridAutoFlow'))}
            showOverlay={showGridOverlay}
            scope={scope}
            onPatch={onPatch}
            onReset={onReset}
            onToggleOverlay={onToggleGridOverlay}
          />
          <PropertyField label="Justify Items" modified={hasValue(read('_justifyItems'))} scope={scope} onReset={() => onReset(['_justifyItems'])}>
            <select value={str(read('_justifyItems'))} onChange={(e) => togglePatch('_justifyItems', e.target.value)}>
              <option value="">Default</option>
              <option value="start">start</option>
              <option value="center">center</option>
              <option value="end">end</option>
              <option value="stretch">stretch</option>
            </select>
          </PropertyField>
        </>
      )}

      <PropertyField label="Gap" modified={hasValue(read('_gap'))} scope={scope} onReset={() => onReset(['_gap'])}>
        <UnitValueInput varFilter="gap" value={str(read('_gap'))} placeholder={str(effective('_gap')) || '1rem'} defaultUnit="rem" onChange={(v) => onPatch({ _gap: v })} />
      </PropertyField>

      <div className="rgmx-ed-row">
        <PropertyField label="Row Gap" modified={hasValue(read('_rowGap'))} scope={scope} onReset={() => onReset(['_rowGap'])}>
          <UnitValueInput varFilter="gap" value={str(read('_rowGap'))} placeholder="auto" onChange={(v) => onPatch({ _rowGap: v })} />
        </PropertyField>
        <PropertyField label="Col Gap" modified={hasValue(read('_columnGap'))} scope={scope} onReset={() => onReset(['_columnGap'])}>
          <UnitValueInput varFilter="gap" value={str(read('_columnGap'))} placeholder="auto" onChange={(v) => onPatch({ _columnGap: v })} />
        </PropertyField>
      </div>

      <PropertyField label="Align Self" modified={hasValue(read('_alignSelf'))} scope={scope} onReset={() => onReset(['_alignSelf'])}>
        <select value={str(read('_alignSelf'))} onChange={(e) => togglePatch('_alignSelf', e.target.value)}>
          <option value="">Default</option>
          <option value="auto">auto</option>
          <option value="flex-start">flex-start</option>
          <option value="center">center</option>
          <option value="flex-end">flex-end</option>
          <option value="stretch">stretch</option>
        </select>
      </PropertyField>

      <PropertyField label="Width" modified={hasValue(read('_width'))} scope={scope} onReset={() => onReset(['_width'])}>
        <UnitValueInput varFilter="width" value={str(read('_width'))} placeholder={str(effective('_width')) || '100%'} defaultUnit="%" onChange={(v) => onPatch({ _width: v })} />
      </PropertyField>

      <PropertyField label="Max Width" modified={hasValue(read('_maxWidth'))} scope={scope} onReset={() => onReset(['_maxWidth'])}>
        <UnitValueInput varFilter="width" value={str(read('_maxWidth'))} placeholder={str(effective('_maxWidth')) || '1140px'} onChange={(v) => onPatch({ _maxWidth: v })} />
      </PropertyField>

      <PropertyField label="Min Width" modified={hasValue(read('_minWidth'))} scope={scope} onReset={() => onReset(['_minWidth'])}>
        <UnitValueInput varFilter="width" value={str(read('_minWidth'))} placeholder="auto" onChange={(v) => onPatch({ _minWidth: v })} />
      </PropertyField>

      <PropertyField label="Height" modified={hasValue(read('_height'))} scope={scope} onReset={() => onReset(['_height'])}>
        <UnitValueInput varFilter="height" value={str(read('_height'))} placeholder="auto" onChange={(v) => onPatch({ _height: v })} />
      </PropertyField>

      <div className="rgmx-ed-row">
        <PropertyField label="Min Height" modified={hasValue(read('_minHeight'))} scope={scope} onReset={() => onReset(['_minHeight'])}>
          <UnitValueInput varFilter="height" value={str(read('_minHeight'))} placeholder="auto" onChange={(v) => onPatch({ _minHeight: v })} />
        </PropertyField>
        <PropertyField label="Max Height" modified={hasValue(read('_maxHeight'))} scope={scope} onReset={() => onReset(['_maxHeight'])}>
          <UnitValueInput varFilter="height" value={str(read('_maxHeight'))} placeholder="none" onChange={(v) => onPatch({ _maxHeight: v })} />
        </PropertyField>
      </div>

      <div className="rgmx-ed-row">
        <PropertyField label="Position" modified={hasValue(position)} scope={scope} onReset={() => onReset(['_position'])}>
          <select value={position} onChange={(e) => togglePatch('_position', e.target.value)}>
            <option value="">Default</option>
            <option value="relative">relative</option>
            <option value="absolute">absolute</option>
            <option value="sticky">sticky</option>
            <option value="fixed">fixed</option>
          </select>
        </PropertyField>
        <PropertyField label="Z-Index" modified={hasValue(read('_zIndex'))} scope={scope} onReset={() => onReset(['_zIndex'])}>
          <input value={str(read('_zIndex'))} placeholder="auto" onChange={(e) => onPatch({ _zIndex: e.target.value })} />
        </PropertyField>
      </div>

      {(effectivePosition === 'relative' || effectivePosition === 'absolute' || effectivePosition === 'sticky' || effectivePosition === 'fixed') && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
          <PropertyField label="Top" modified={hasValue(read('_top'))} scope={scope} onReset={() => onReset(['_top'])}>
            <input value={str(read('_top'))} placeholder="auto" onChange={(e) => onPatch({ _top: e.target.value })} />
          </PropertyField>
          <PropertyField label="Right" modified={hasValue(read('_right'))} scope={scope} onReset={() => onReset(['_right'])}>
            <input value={str(read('_right'))} placeholder="auto" onChange={(e) => onPatch({ _right: e.target.value })} />
          </PropertyField>
          <PropertyField label="Bottom" modified={hasValue(read('_bottom'))} scope={scope} onReset={() => onReset(['_bottom'])}>
            <input value={str(read('_bottom'))} placeholder="auto" onChange={(e) => onPatch({ _bottom: e.target.value })} />
          </PropertyField>
          <PropertyField label="Left" modified={hasValue(read('_left'))} scope={scope} onReset={() => onReset(['_left'])}>
            <input value={str(read('_left'))} placeholder="auto" onChange={(e) => onPatch({ _left: e.target.value })} />
          </PropertyField>
        </div>
      )}

      {(parentIsGrid || hasValue(read('_gridColumn')) || hasValue(read('_gridRow'))) && (
        <div className="rgmx-ed-row">
          <PropertyField label="Grid Col Span" modified={hasValue(read('_gridColumn'))} scope={scope} onReset={() => onReset(['_gridColumn'])}>
            <input value={str(read('_gridColumn'))} placeholder="span 2" onChange={(e) => onPatch({ _gridColumn: e.target.value })} />
          </PropertyField>
          <PropertyField label="Grid Row Span" modified={hasValue(read('_gridRow'))} scope={scope} onReset={() => onReset(['_gridRow'])}>
            <input value={str(read('_gridRow'))} placeholder="span 2" onChange={(e) => onPatch({ _gridRow: e.target.value })} />
          </PropertyField>
        </div>
      )}

      <div className="rgmx-ed-row">
        <PropertyField label="Overflow" modified={hasValue(read('_overflow'))} scope={scope} onReset={() => onReset(['_overflow'])}>
          <select value={str(read('_overflow'))} onChange={(e) => togglePatch('_overflow', e.target.value)}>
            <option value="">Default</option>
            <option value="visible">visible</option>
            <option value="hidden">hidden</option>
            <option value="auto">auto</option>
            <option value="scroll">scroll</option>
            <option value="clip">clip</option>
          </select>
        </PropertyField>
        <PropertyField label="Opacity" modified={hasValue(read('_opacity'))} scope={scope} onReset={() => onReset(['_opacity'])}>
          <input value={str(read('_opacity'))} placeholder="1" onChange={(e) => onPatch({ _opacity: e.target.value })} />
        </PropertyField>
      </div>
    </AccordionGroup>
  );
}
