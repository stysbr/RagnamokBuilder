import type { BreakpointConfig } from '@shared/style';

interface ThemeBreakpointsSectionProps {
  themeStyles: Record<string, Record<string, unknown>>;
  breakpoints: BreakpointConfig[];
  onChangeThemeStyles: (next: Record<string, Record<string, unknown>>) => void;
  onChangeBreakpoints: (next: BreakpointConfig[]) => void;
}

const GROUPS = ['body', 'headings', 'links', 'container', 'section', 'button'] as const;
const str = (v: unknown) => (typeof v === 'string' ? v : '');

export function ThemeBreakpointsSection({
  themeStyles,
  breakpoints,
  onChangeThemeStyles,
  onChangeBreakpoints,
}: ThemeBreakpointsSectionProps) {
  const patchGroup = (group: string, patch: Record<string, unknown>) => {
    onChangeThemeStyles({
      ...themeStyles,
      [group]: { ...(themeStyles[group] ?? {}), ...patch },
    });
  };

  const updateBpWidth = (idx: number, width: number) => {
    onChangeBreakpoints(breakpoints.map((bp, i) => (i === idx ? { ...bp, width: Math.max(320, width) } : bp)));
  };

  return (
    <div className="rgmx-gs-section">
      <h2>Theme Styles &amp; Typography</h2>
      <p className="rgmx-gs-sub">Site-wide default styles applied to base HTML elements and layout primitives.</p>

      <div className="rgmx-gs-theme-grid">
        {GROUPS.map((group) => {
          const g = themeStyles[group] ?? {};
          return (
            <div key={group} className="rgmx-gs-theme-card">
              <h3 style={{ textTransform: 'capitalize' }}>{group}</h3>
              <div className="rgmx-gs-form-grid">
                <label><span>Color</span><input value={str(g._color)} placeholder="var(--rgmx-text)" onChange={(e) => patchGroup(group, { _color: e.target.value })} /></label>
                <label><span>Background</span><input value={str(g._backgroundColor)} placeholder="var(--rgmx-bg)" onChange={(e) => patchGroup(group, { _backgroundColor: e.target.value })} /></label>
                <label><span>Font Family</span><input value={str(g._fontFamily)} placeholder="Inter, system-ui" onChange={(e) => patchGroup(group, { _fontFamily: e.target.value })} /></label>
                <label><span>Font Size</span><input value={str(g._fontSize)} placeholder="16px" onChange={(e) => patchGroup(group, { _fontSize: e.target.value })} /></label>
                <label><span>Line Height</span><input value={str(g._lineHeight)} placeholder="1.6" onChange={(e) => patchGroup(group, { _lineHeight: e.target.value })} /></label>
                <label><span>Max Width</span><input value={str(g._maxWidth)} placeholder="1140px" onChange={(e) => patchGroup(group, { _maxWidth: e.target.value })} /></label>
              </div>
            </div>
          );
        })}
      </div>

      <h2 style={{ marginTop: 24 }}>Responsive Breakpoints</h2>
      <div className="rgmx-gs-list">
        {breakpoints.map((bp, idx) => (
          <div key={bp.key} className="rgmx-gs-item-row">
            <strong>{bp.label}</strong>
            <code className="rgmx-gs-mono">{bp.key}</code>
            <input type="number" min={320} value={bp.width} onChange={(e) => updateBpWidth(idx, Number(e.target.value))} />
            <span className="rgmx-gs-row-meta">{bp.isBase ? 'Base' : 'max-width px'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
