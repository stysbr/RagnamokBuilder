import { useState } from 'react';
import type { ColorPalette } from '@shared/style';

interface PalettesSectionProps {
  palettes: ColorPalette[];
  onChange: (next: ColorPalette[]) => void;
}

export function PalettesSection({ palettes, onChange }: PalettesSectionProps) {
  const [newName, setNewName] = useState('');
  const [newHex, setNewHex] = useState('#3b82f6');

  const active = palettes[0] ?? { id: 'default', name: 'Default Palette', colors: [] };

  const updateActiveColors = (colors: ColorPalette['colors']) => {
    const updated: ColorPalette = { ...active, colors };
    onChange(palettes.length > 0 ? [updated, ...palettes.slice(1)] : [updated]);
  };

  const addSwatch = () => {
    const label = newName.trim();
    if (!label) return;
    const id = label.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    updateActiveColors([...active.colors, { id, name: label, raw: newHex }]);
    setNewName('');
  };

  const updateSwatch = (idx: number, patch: Partial<{ name: string; raw: string }>) => {
    updateActiveColors(active.colors.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };

  const removeSwatch = (idx: number) => {
    updateActiveColors(active.colors.filter((_, i) => i !== idx));
  };

  return (
    <div className="rgm-gs-section">
      <h2>Global Colors ({active.colors.length})</h2>
      <p className="rgm-gs-sub">Define brand colors used across the palette picker and site design system.</p>

      <div className="rgm-gs-add-row">
        <input type="color" value={newHex} onChange={(e) => setNewHex(e.target.value)} className="rgm-gs-color-pick" />
        <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Color name (e.g. Brand Accent)" />
        <button type="button" className="rgm-gs-btn rgm-gs-btn--primary" onClick={addSwatch}>+ Add Color</button>
      </div>

      <div className="rgm-gs-list">
        {active.colors.map((swatch, idx) => (
          <div key={`${swatch.id}-${idx}`} className="rgm-gs-item-row">
            <input
              type="color"
              value={swatch.raw.startsWith('#') && swatch.raw.length === 7 ? swatch.raw : '#3b82f6'}
              onChange={(e) => updateSwatch(idx, { raw: e.target.value })}
              className="rgm-gs-color-pick"
            />
            <input value={swatch.name} onChange={(e) => updateSwatch(idx, { name: e.target.value })} />
            <input value={swatch.raw} onChange={(e) => updateSwatch(idx, { raw: e.target.value })} className="rgm-gs-mono" />
            <button type="button" className="rgm-gs-icon-del" onClick={() => removeSwatch(idx)} title="Delete color">×</button>
          </div>
        ))}
      </div>
    </div>
  );
}
