import type { ActiveScopeKind } from '@shared/styleTarget';
import { hasValue } from '@shared/styleTarget';
import { PropertyField } from './PropertyField';

interface CssGridVisualBuilderProps {
  columns: string;
  rows: string;
  autoFlow: string;
  showOverlay: boolean;
  scope: ActiveScopeKind;
  onPatch: (patch: Record<string, unknown>) => void;
  onReset: (keys: string[]) => void;
  onToggleOverlay: (show: boolean) => void;
}

const PRESETS = [
  { label: '2 Col', cols: 'repeat(2, minmax(0, 1fr))' },
  { label: '3 Col', cols: 'repeat(3, minmax(0, 1fr))' },
  { label: '4 Col', cols: 'repeat(4, minmax(0, 1fr))' },
  { label: '1/3', cols: '1fr 3fr' },
  { label: 'Auto', cols: 'repeat(auto-fit, minmax(240px, 1fr))' },
];

export function CssGridVisualBuilder({
  columns,
  rows,
  autoFlow,
  showOverlay,
  scope,
  onPatch,
  onReset,
  onToggleOverlay,
}: CssGridVisualBuilderProps) {
  const tracks = columns ? columns.split(/\s+/).filter(Boolean) : [];
  const isSimpleTracks = tracks.length > 0 && !columns.includes('repeat(') && !columns.includes('minmax(');

  const addTrack = () => onPatch({ _gridTemplateColumns: isSimpleTracks ? `${columns} 1fr` : '1fr 1fr' });
  const removeTrack = (idx: number) => {
    const next = tracks.filter((_, i) => i !== idx).join(' ');
    onPatch({ _gridTemplateColumns: next });
  };

  return (
    <div className="rgmx-ed-grid-builder">
      <div className="rgmx-ed-panel-header" style={{ marginBottom: '4px' }}>
        <span className="rgmx-ed-muted">Grid Presets</span>
        <button
          type="button"
          className={`rgmx-ed-btn ${showOverlay ? 'rgmx-ed-btn--active' : ''}`}
          onClick={() => onToggleOverlay(!showOverlay)}
          title="Show Grid Overlay lines on canvas"
        >
          Overlay
        </button>
      </div>
      <div className="rgmx-ed-preset-row">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            className={`rgmx-ed-btn ${columns === p.cols ? 'rgmx-ed-btn--active' : ''}`}
            onClick={() => onPatch({ _gridTemplateColumns: p.cols })}
          >
            {p.label}
          </button>
        ))}
      </div>

      {isSimpleTracks && (
        <div className="rgmx-ed-chips" style={{ marginTop: '4px' }}>
          {tracks.map((tr, i) => (
            <span key={`${tr}-${i}`} className="rgmx-ed-chip">
              <span className="rgmx-ed-chip__lbl">{tr}</span>
              <button type="button" className="rgmx-ed-chip__x" onClick={() => removeTrack(i)}>×</button>
            </span>
          ))}
          <button type="button" className="rgmx-ed-btn" onClick={addTrack}>+ Col</button>
        </div>
      )}

      <PropertyField label="Columns" modified={hasValue(columns)} scope={scope} onReset={() => onReset(['_gridTemplateColumns'])}>
        <input value={columns} placeholder="repeat(3, 1fr)" onChange={(e) => onPatch({ _gridTemplateColumns: e.target.value })} />
      </PropertyField>
      <PropertyField label="Rows" modified={hasValue(rows)} scope={scope} onReset={() => onReset(['_gridTemplateRows'])}>
        <input value={rows} placeholder="auto" onChange={(e) => onPatch({ _gridTemplateRows: e.target.value })} />
      </PropertyField>
      <PropertyField label="Auto Flow" modified={hasValue(autoFlow)} scope={scope} onReset={() => onReset(['_gridAutoFlow'])}>
        <select value={autoFlow} onChange={(e) => onPatch({ _gridAutoFlow: e.target.value })}>
          <option value="">Default (row)</option>
          <option value="row">row</option>
          <option value="column">column</option>
          <option value="dense">dense</option>
        </select>
      </PropertyField>
    </div>
  );
}
