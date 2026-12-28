import { useState } from 'react';
import type { GlobalClassItem } from '@shared/style';
import {
  deleteScopedKey,
  hasValue,
  patchScopedSettings,
  readScopedValue,
  type PseudoState,
} from '@shared/styleTarget';

interface ClassesSectionProps {
  classes: GlobalClassItem[];
  onChange: (next: GlobalClassItem[]) => void;
  unusedNames?: string[];
  onCleanedUnused?: () => void;
}

const PSEUDO_OPTIONS: Array<{ value: PseudoState; label: string }> = [
  { value: ':hover', label: ':hover' },
  { value: ':focus', label: ':focus' },
  { value: ':active', label: ':active' },
  { value: '::before', label: '::before' },
  { value: '::after', label: '::after' },
];

const str = (v: unknown) => (typeof v === 'string' ? v : '');

function classHasPseudo(settings: Record<string, unknown>, state: PseudoState): boolean {
  const bucket = (settings._pseudo as Record<string, Record<string, unknown>> | undefined)?.[state];
  if (!bucket || typeof bucket !== 'object') return false;
  return Object.values(bucket).some((v) => hasValue(v));
}

export function ClassesSection({ classes, onChange, unusedNames = [], onCleanedUnused }: ClassesSectionProps) {
  const [newName, setNewName] = useState('');
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState<string | null>(classes[0]?.id ?? null);
  const [activePseudo, setActivePseudo] = useState<PseudoState>('');

  const unusedSet = new Set(unusedNames);
  const q = search.trim().toLowerCase();
  const visibleClasses = classes.filter((c) => !q || c.name.toLowerCase().includes(q));
  const selected = classes.find((c) => c.id === activeId) ?? classes[0] ?? null;

  const addClass = () => {
    const clean = newName.trim().replace(/^\./, '').replace(/[^a-zA-Z0-9_-]/g, '-');
    if (!clean) return;
    if (classes.some((c) => c.name === clean)) {
      const existing = classes.find((c) => c.name === clean);
      if (existing) setActiveId(existing.id);
      setNewName('');
      return;
    }
    const created: GlobalClassItem = { id: `cls_${clean}`, name: clean, category: 'ui', locked: false, settings: {} };
    onChange([...classes, created]);
    setActiveId(created.id);
    setActivePseudo('');
    setNewName('');
  };

  const readVal = (key: string): string => {
    if (!selected) return '';
    return str(readScopedValue(selected.settings, key, 'desktop', true, activePseudo));
  };

  const setVal = (key: string, value: string) => {
    if (!selected || selected.locked) return;
    const nextSettings = value === ''
      ? deleteScopedKey(selected.settings, key, 'desktop', true, activePseudo)
      : patchScopedSettings(selected.settings, { [key]: value }, 'desktop', true, activePseudo);
    onChange(classes.map((c) => (c.id === selected.id ? { ...c, settings: nextSettings } : c)));
  };

  const patchCustomCss = (value: string) => {
    setVal('_cssCustom', value);
  };

  const toggleLock = (id: string) => {
    onChange(classes.map((c) => (c.id === id ? { ...c, locked: !c.locked } : c)));
  };

  const removeClass = (id: string) => {
    const next = classes.filter((c) => c.id !== id);
    onChange(next);
    if (activeId === id) {
      setActiveId(next[0]?.id ?? null);
      setActivePseudo('');
    }
  };

  return (
    <div className="rgmx-gs-section">
      <h2>Global Classes ({classes.length})</h2>
      <p className="rgmx-gs-sub">Click any class and toggle a pseudo-state (<code>:hover</code>, <code>:focus</code>, <code>:active</code>) just like Bricks.</p>

      <div className="rgmx-gs-add-row">
        <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. card-glass or btn-outline" className="rgmx-gs-mono" />
        <button type="button" className="rgmx-gs-btn rgmx-gs-btn--primary" onClick={addClass}>+ Create Class</button>
        <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter classes..." style={{ paddingRight: 26 }} />
          {search !== '' && (
            <button type="button" onClick={() => setSearch('')} aria-label="Clear search" title="Clear search" style={{ position: 'absolute', right: 6, background: 'transparent', border: 0, cursor: 'pointer', color: 'inherit', opacity: 0.7, padding: '0 4px', fontSize: 14, lineHeight: 1 }}>×</button>
          )}
        </div>
        {unusedNames.length > 0 && (
          <button
            type="button"
            className="rgmx-gs-btn"
            onClick={() => {
              onChange(classes.filter((c) => c.locked || !unusedSet.has(c.name)));
              onCleanedUnused?.();
            }}
            title="Remove unlocked unused classes"
          >
            Clean Unused ({unusedNames.length})
          </button>
        )}
      </div>

      <div className="rgmx-gs-class-grid">
        <div className="rgmx-gs-class-list">
          {visibleClasses.map((cls) => (
            <div
              key={cls.id}
              className={`rgmx-gs-class-row ${selected?.id === cls.id ? 'is-active' : ''}`}
              onClick={() => {
                setActiveId(cls.id);
                setActivePseudo('');
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setActiveId(cls.id);
                  setActivePseudo('');
                }
              }}
            >
              <code>.{cls.name}{unusedSet.has(cls.name) ? ' *' : ''}</code>
              <span className="rgmx-gs-row-acts" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className={`rgmx-gs-pill-btn ${cls.locked ? 'is-locked' : ''}`}
                  onClick={() => toggleLock(cls.id)}
                  title={cls.locked ? 'Unlock class' : 'Lock class'}
                >
                  {cls.locked ? 'Locked' : 'Lock'}
                </button>
                <button type="button" className="rgmx-gs-icon-del" onClick={() => removeClass(cls.id)} title="Delete class">×</button>
              </span>
            </div>
          ))}
        </div>

        {selected && (
          <div className="rgmx-gs-class-editor">
            <div className="rgmx-gs-editor-head">
              <h3>.{selected.name}{activePseudo} {selected.locked ? '(Locked)' : ''}</h3>
              <div className="rgmx-gs-pseudo-bar" role="group" aria-label="Pseudo-states">
                {PSEUDO_OPTIONS.map((p) => {
                  const isActive = activePseudo === p.value;
                  const modified = classHasPseudo(selected.settings, p.value);
                  return (
                    <button
                      key={p.value}
                      type="button"
                      className={`rgmx-gs-pseudo-pill ${isActive ? 'is-active' : ''} ${modified ? 'has-styles' : ''}`}
                      onClick={() => setActivePseudo(isActive ? '' : p.value)}
                      title={isActive ? `Exit ${p.label} (back to Default)` : `Edit ${p.label}`}
                    >
                      {modified && <span className="rgmx-gs-pseudo-dot" />}
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {activePseudo !== '' && (
              <button type="button" className="rgmx-gs-pseudo-banner" onClick={() => setActivePseudo('')}>
                <span>Editing <code>.{selected.name}{activePseudo}</code></span>
                <span>× Back to Default</span>
              </button>
            )}

            <div className="rgmx-gs-form-grid">
              <label><span>Background</span><input disabled={selected.locked} value={readVal('_backgroundColor')} placeholder="var(--rgmx-surface)" onChange={(e) => setVal('_backgroundColor', e.target.value)} /></label>
              <label><span>Text Color</span><input disabled={selected.locked} value={readVal('_color')} placeholder="var(--rgmx-text)" onChange={(e) => setVal('_color', e.target.value)} /></label>
              <label><span>Border</span><input disabled={selected.locked} value={readVal('_border')} placeholder="1px solid var(--rgmx-border)" onChange={(e) => setVal('_border', e.target.value)} /></label>
              <label><span>Border Radius</span><input disabled={selected.locked} value={readVal('_borderRadius')} placeholder="10px" onChange={(e) => setVal('_borderRadius', e.target.value)} /></label>
              <label><span>Box Shadow</span><input disabled={selected.locked} value={readVal('_boxShadow')} placeholder="0 8px 24px rgba(0,0,0,.35)" onChange={(e) => setVal('_boxShadow', e.target.value)} /></label>
              <label><span>Transform</span><input disabled={selected.locked} value={readVal('_transform')} placeholder="translateY(-2px)" onChange={(e) => setVal('_transform', e.target.value)} /></label>
              <label><span>Opacity</span><input disabled={selected.locked} value={readVal('_opacity')} placeholder="0.9" onChange={(e) => setVal('_opacity', e.target.value)} /></label>
              <label><span>Transition</span><input disabled={selected.locked} value={readVal('_transition')} placeholder="all 180ms ease" onChange={(e) => setVal('_transition', e.target.value)} /></label>
              {activePseudo === '' && (
                <>
                  <label><span>Font Size</span><input disabled={selected.locked} value={readVal('_fontSize')} placeholder="1rem" onChange={(e) => setVal('_fontSize', e.target.value)} /></label>
                  <label><span>Font Weight</span><input disabled={selected.locked} value={readVal('_fontWeight')} placeholder="600" onChange={(e) => setVal('_fontWeight', e.target.value)} /></label>
                  <label><span>Display</span><input disabled={selected.locked} value={readVal('_display')} placeholder="inline-flex / flex / grid" onChange={(e) => setVal('_display', e.target.value)} /></label>
                  <label><span>Gap</span><input disabled={selected.locked} value={readVal('_gap')} placeholder="0.75rem" onChange={(e) => setVal('_gap', e.target.value)} /></label>
                </>
              )}
            </div>
            <label className="rgmx-gs-full-field">
              <span>Custom CSS for <code>.{selected.name}{activePseudo}</code> (supports <code>%root%</code>)</span>
              <textarea rows={4} disabled={selected.locked} className="rgmx-gs-mono" value={readVal('_cssCustom')} onChange={(e) => patchCustomCss(e.target.value)} />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
