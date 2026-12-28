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
  const colors = Array.isArray(active.colors) ? active.colors : [];

  const getSwatchRaw = (swatch: { raw?: string; value?: string }): string =>
    typeof swatch.raw === 'string' ? swatch.raw : typeof swatch.value === 'string' ? swatch.value : '';

  const updateActiveColors = (nextColors: ColorPalette['colors']) => {
    const updated: ColorPalette = { ...active, colors: nextColors };
    onChange(palettes.length > 0 ? [updated, ...palettes.slice(1)] : [updated]);
  };

  const addSwatch = () => {
    const label = newName.trim();
    if (!label) return;
    const id = label.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    updateActiveColors([...colors, { id, name: label, raw: newHex }]);
    setNewName('');
  };

  const updateSwatch = (idx: number, patch: Partial<{ name: string; raw: string }>) => {
    updateActiveColors(colors.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };

  const removeSwatch = (idx: number) => {
    updateActiveColors(colors.filter((_, i) => i !== idx));
  };

  return (
    <div className="rgmx-gs-section">
      <h2>Global Colors ({colors.length})</h2>
      <p className="rgmx-gs-sub">Define brand colors used across the palette picker and site design system.</p>

      <div className="rgmx-gs-add-row">
        <input type="color" value={newHex} onChange={(e) => setNewHex(e.target.value)} className="rgmx-gs-color-pick" />
        <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Color name (e.g. Brand Accent)" />
        <button type="button" className="rgmx-gs-btn rgmx-gs-btn--primary" onClick={addSwatch}>+ Add Color</button>
      </div>

      <div className="rgmx-gs-list">
        {colors.map((swatch, idx) => {
          const rawVal = getSwatchRaw(swatch as { raw?: string; value?: string });
          return (
            <div key={`${swatch.id}-${idx}`} className="rgmx-gs-item-row">
              <input
                type="color"
                value={rawVal.startsWith('#') && rawVal.length === 7 ? rawVal : '#3b82f6'}
                onChange={(e) => updateSwatch(idx, { raw: e.target.value })}
                className="rgmx-gs-color-pick"
              />
              <input value={swatch.name} onChange={(e) => updateSwatch(idx, { name: e.target.value })} />
              <input value={rawVal} onChange={(e) => updateSwatch(idx, { raw: e.target.value })} className="rgmx-gs-mono" />
              <button type="button" className="rgmx-gs-icon-del" onClick={() => removeSwatch(idx)} title="Delete color">×</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
