import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { CursorArrowIcon, LockClosedIcon } from '@radix-ui/react-icons';
import { useEditorStore } from '../store/useEditorStore';
import { hasValue, sanitizePseudoSelector, type PseudoState } from '@shared/styleTarget';

const BASE_PSEUDOS: Array<{ value: PseudoState; label: string }> = [
  { value: ':hover', label: ':hover' },
  { value: ':focus', label: ':focus' },
  { value: ':active', label: ':active' },
  { value: '::before', label: '::before' },
  { value: '::after', label: '::after' },
];

function stateHasStyles(
  settings: Record<string, unknown>,
  state: PseudoState,
  breakpoint: string,
  isBase: boolean,
): boolean {
  const bucket = isBase
    ? (settings._pseudo as Record<string, Record<string, unknown>> | undefined)?.[state]
    : ((settings._breakpoints as Record<string, Record<string, unknown>> | undefined)?.[breakpoint]?._pseudo as Record<string, Record<string, unknown>> | undefined)?.[state];
  if (!bucket || typeof bucket !== 'object') return false;
  return Object.values(bucket).some((v) => hasValue(v));
}

function collectExtraPseudos(settings: Record<string, unknown>, breakpoint: string, isBase: boolean): string[] {
  const known = new Set<string>(BASE_PSEUDOS.map((p) => p.value));
  const map = isBase
    ? (settings._pseudo as Record<string, unknown> | undefined)
    : ((settings._breakpoints as Record<string, unknown> | undefined)?.[breakpoint] as Record<string, unknown> | undefined)?._pseudo as Record<string, unknown> | undefined;
  if (!map || typeof map !== 'object') return [];
  return Object.keys(map).filter((k) => k && !known.has(k));
}

function sanitizeClassName(raw: string): string {
  return raw.trim().replace(/^\./, '').replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase();
}

export function ClassStateBar({ elementId }: { elementId: string }) {
  const node = useEditorStore((s) => s.elementsById[elementId]);
  const elementsById = useEditorStore((s) => s.elementsById);
  const globalClasses = useEditorStore((s) => s.globalStyles.globalClasses);
  const breakpoints = useEditorStore((s) => s.globalStyles.breakpoints);
  const activeClassId = useEditorStore((s) => s.activeClassId);
  const activePseudo = useEditorStore((s) => s.activePseudo);
  const activeBreakpoint = useEditorStore((s) => s.activeBreakpoint);
  const setActiveClassId = useEditorStore((s) => s.setActiveClassId);
  const setActivePseudo = useEditorStore((s) => s.setActivePseudo);
  const stateStudioId = useEditorStore((s) => s.stateStudioId);
  const setStateStudioId = useEditorStore((s) => s.setStateStudioId);
  const attachGlobalClass = useEditorStore((s) => s.attachGlobalClass);
  const detachGlobalClass = useEditorStore((s) => s.detachGlobalClass);
  const upsertGlobalClass = useEditorStore((s) => s.upsertGlobalClass);
  const deleteGlobalClass = useEditorStore((s) => s.deleteGlobalClass);
  const toggleLockGlobalClass = useEditorStore((s) => s.toggleLockGlobalClass);
  const updateElementSettings = useEditorStore((s) => s.updateElementSettings);

  const [input, setInput] = useState('');
  const [classListOpen, setClassListOpen] = useState(false);
  const [pseudoOpen, setPseudoOpen] = useState(false);
  const [customPseudo, setCustomPseudo] = useState('');
  const [chipMenu, setChipMenu] = useState<{ clsName: string; x: number; y: number } | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!classListOpen && !pseudoOpen && !chipMenu) return;
    const onDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setClassListOpen(false);
        setPseudoOpen(false);
      }
      setChipMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setClassListOpen(false);
        setPseudoOpen(false);
        setChipMenu(null);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [classListOpen, pseudoOpen, chipMenu]);

  if (!node) return null;

  const attached = (typeof node.settings._cssClasses === 'string' ? node.settings._cssClasses.split(/\s+/) : []).filter(Boolean);
  const attachedSet = new Set(attached);
  const activeClassObj = globalClasses.find((c) => c.id === activeClassId);
  const activeSettings = activeClassObj ? activeClassObj.settings : node.settings;
  const isBase = breakpoints.find((b) => b.key === activeBreakpoint)?.isBase ?? true;

  const extraPseudos = collectExtraPseudos(activeSettings, activeBreakpoint, isBase);
  if (activePseudo && !BASE_PSEUDOS.some((p) => p.value === activePseudo) && !extraPseudos.includes(activePseudo)) {
    extraPseudos.push(activePseudo);
  }
  const allPseudos = [
    ...BASE_PSEUDOS,
    ...extraPseudos.map((k) => ({ value: k as PseudoState, label: k })),
  ];
  const anyPseudoStyled = allPseudos.some((p) => stateHasStyles(activeSettings, p.value, activeBreakpoint, isBase));

  const cleanInput = sanitizeClassName(input);
  const filteredClasses = globalClasses.filter((c) =>
    !cleanInput || c.name.toLowerCase().includes(cleanInput),
  );
  const exactExists = cleanInput !== '' && globalClasses.some((c) => c.name === cleanInput);

  const handleAttach = (rawName: string) => {
    const clean = sanitizeClassName(rawName);
    if (!clean) return;
    attachGlobalClass(elementId, clean);
    setInput('');
    setClassListOpen(false);
  };

  const handleAddCustomPseudo = () => {
    const clean = sanitizePseudoSelector(customPseudo);
    if (!clean) return;
    setActivePseudo(clean);
    setCustomPseudo('');
    setPseudoOpen(false);
  };

  const selectPseudo = (state: PseudoState) => {
    setActivePseudo(activePseudo === state ? '' : state);
    setPseudoOpen(false);
  };

  const openChipMenu = (e: ReactMouseEvent, clsName: string) => {
    e.preventDefault();
    e.stopPropagation();
    setChipMenu({ clsName, x: e.clientX, y: e.clientY });
  };

  const handleRenameClass = (oldName: string) => {
    const clsObj = globalClasses.find((c) => c.name === oldName);
    const nextRaw = window.prompt(`Rename class ".${oldName}" to:`, oldName);
    if (!nextRaw) return;
    const nextName = sanitizeClassName(nextRaw);
    if (!nextName || nextName === oldName) return;
    if (globalClasses.some((c) => c.name === nextName)) {
      window.alert(`Class ".${nextName}" already exists.`);
      return;
    }
    if (clsObj) {
      upsertGlobalClass({ ...clsObj, name: nextName });
    }
    for (const el of Object.values(elementsById)) {
      const raw = typeof el.settings._cssClasses === 'string' ? el.settings._cssClasses : '';
      const tokens = raw.split(/\s+/).filter(Boolean);
      if (tokens.includes(oldName)) {
        const replaced = tokens.map((t) => (t === oldName ? nextName : t)).join(' ');
        updateElementSettings(el.id, { _cssClasses: replaced });
      }
    }
  };

  const handleDuplicateClass = (clsName: string) => {
    const clsObj = globalClasses.find((c) => c.name === clsName);
    if (!clsObj) return;
    const copyName = `${clsName}-copy`;
    const copyId = `cls_${Math.random().toString(16).slice(2, 8)}`;
    upsertGlobalClass({
      ...clsObj,
      id: copyId,
      name: copyName,
      locked: false,
      settings: JSON.parse(JSON.stringify(clsObj.settings)) as Record<string, unknown>,
    });
    attachGlobalClass(elementId, copyName);
    setActiveClassId(copyId);
  };

  const chipMenuCls = chipMenu ? globalClasses.find((c) => c.name === chipMenu.clsName) ?? null : null;

  return (
    <div className="rgmx-ed-class-bar" ref={barRef}>
      <div className="rgmx-ed-chips">
        <button
          type="button"
          className={`rgmx-ed-chip ${activeClassId === null ? 'is-id-active' : ''}`}
          onClick={() => setActiveClassId(null)}
          title="Edit styles on element #ID"
        >
          #{node.id}
        </button>
        {attached.map((clsName) => {
          const clsObj = globalClasses.find((c) => c.name === clsName);
          const isEditing = Boolean(clsObj && activeClassId === clsObj.id);
          return (
            <span
              key={clsName}
              className={`rgmx-ed-chip ${isEditing ? 'is-class-active' : ''} ${clsObj?.locked ? 'is-locked' : ''}`}
              onContextMenu={(e) => openChipMenu(e, clsName)}
              title="Click to edit class · Right-click for class actions"
            >
              <button
                type="button"
                className="rgmx-ed-chip__lbl"
                onClick={() => {
                  if (clsObj) setActiveClassId(isEditing ? null : clsObj.id);
                  else attachGlobalClass(elementId, clsName);
                }}
              >
                {clsObj?.locked && <span className="rgmx-ed-chip__lock" aria-hidden="true" style={{ display: 'inline-flex' }}><LockClosedIcon width={10} height={10} /></span>}
                .{clsName}
              </button>
              <button
                type="button"
                className="rgmx-ed-chip__x"
                onClick={() => detachGlobalClass(elementId, clsName)}
                title={`Remove .${clsName}`}
              >
                ×
              </button>
            </span>
          );
        })}
        {activePseudo !== '' && (
          <span className="rgmx-ed-chip is-pseudo-active" title={`Active pseudo-state: ${activePseudo}`}>
            <span className="rgmx-ed-chip__lbl">{activePseudo}</span>
            <button
              type="button"
              className="rgmx-ed-chip__x"
              onClick={() => setActivePseudo('')}
              title={`Exit ${activePseudo} state`}
              aria-label={`Exit ${activePseudo} state`}
            >
              ×
            </button>
          </span>
        )}
      </div>

      <div className="rgmx-ed-class-input-row">
        <input
          value={input}
          onFocus={() => {
            setClassListOpen(true);
            setPseudoOpen(false);
          }}
          onChange={(e) => {
            setInput(e.target.value);
            setClassListOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAttach(input);
            }
          }}
          placeholder="Search or create .class"
        />
        <button
          type="button"
          className="rgmx-ed-sq-btn"
          onClick={() => (cleanInput ? handleAttach(cleanInput) : setClassListOpen((v) => !v))}
          title="Add or pick global class"
          aria-label="Add class"
        >
          +
        </button>
        <button
          type="button"
          className={`rgmx-ed-sq-btn rgmx-ed-pseudo-trigger ${pseudoOpen || activePseudo !== '' ? 'is-active' : ''}`}
          onClick={() => {
            setPseudoOpen((v) => !v);
            setClassListOpen(false);
          }}
          aria-expanded={pseudoOpen}
          aria-label="Pseudo-classes"
          title={activePseudo ? `Pseudo-state: ${activePseudo}` : 'Pseudo-classes (:hover, :focus, :active, ...)'}
        >
          {anyPseudoStyled && <span className="rgmx-ed-pseudo-trigger__dot" />}
          <CursorArrowIcon width={13} height={13} aria-hidden />
        </button>

        {classListOpen && (
          <div className="rgmx-ed-pseudo-popover rgmx-ed-class-dropdown" role="listbox" aria-label="Global classes">
            {cleanInput && !exactExists && (
              <button
                type="button"
                className="rgmx-ed-cls-opt is-create"
                onClick={() => handleAttach(cleanInput)}
              >
                <span>+ Create <strong>.{cleanInput}</strong></span>
                <small>Enter</small>
              </button>
            )}
            <div className="rgmx-ed-cls-list">
              {filteredClasses.length === 0 ? (
                <div className="rgmx-ed-cls-empty">No matching global classes.</div>
              ) : (
                filteredClasses.map((c) => {
                  const isOn = attachedSet.has(c.name);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={`rgmx-ed-cls-opt ${isOn ? 'is-attached' : ''}`}
                      onClick={() => {
                        if (isOn) {
                          setActiveClassId(c.id);
                          setClassListOpen(false);
                        } else {
                          handleAttach(c.name);
                        }
                      }}
                    >
                      <span className="rgmx-ed-cls-opt__name">
                        {c.locked && <span aria-hidden="true" style={{ display: 'inline-flex' }}><LockClosedIcon width={10} height={10} /></span>}
                        .{c.name}
                      </span>
                      <small>{isOn ? 'Edit' : c.category || 'global'}</small>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {pseudoOpen && (
          <div className="rgmx-ed-pseudo-popover" role="menu" aria-label="Pseudo-states">
            <div className="rgmx-ed-pseudo-grid">
              {allPseudos.map((p) => {
                const isActive = activePseudo === p.value;
                const modified = stateHasStyles(activeSettings, p.value, activeBreakpoint, isBase);
                return (
                  <button
                    key={p.value}
                    type="button"
                    role="menuitem"
                    className={`rgmx-ed-pseudo-pill ${isActive ? 'is-active' : ''} ${modified ? 'has-styles' : ''}`}
                    onClick={() => selectPseudo(p.value)}
                    title={isActive ? `Exit ${p.label} (back to Default)` : `Edit ${p.label} state`}
                  >
                    {modified && <span className="rgmx-ed-pseudo-dot" />}
                    {p.label}
                  </button>
                );
              })}
            </div>
            <div className="rgmx-ed-pseudo-custom">
              <input
                className="rgmx-ed-mono"
                value={customPseudo}
                onChange={(e) => setCustomPseudo(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomPseudo();
                  }
                }}
                placeholder=":focus-within, > a"
              />
              <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={handleAddCustomPseudo}>
                Add
              </button>
            </div>
            {activePseudo !== '' && (
              <button
                type="button"
                className="rgmx-ed-pseudo-clear"
                onClick={() => {
                  setActivePseudo('');
                  setPseudoOpen(false);
                }}
              >
                Reset to Default state
              </button>
            )}
          </div>
        )}
      </div>

      {activePseudo !== '' ? (
        <div className="rgmx-ed-state-row">
          <button
            type="button"
            className="rgmx-ed-pseudo-banner"
            style={{ flex: 1, minWidth: 0 }}
            onClick={() => setActivePseudo('')}
            title="Click to return to Default state"
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              Editing {activeClassObj ? `.${activeClassObj.name}` : `#${node.id}`}{activePseudo} · {activeBreakpoint}
            </span>
            <span>×</span>
          </button>
          <button
            type="button"
            className={`rgmx-hs-compare-btn ${stateStudioId === elementId ? 'is-active' : ''}`}
            onClick={() => setStateStudioId(stateStudioId === elementId ? null : elementId)}
            title="Open Framer-style side-by-side Hover & State Studio"
          >
            {stateStudioId === elementId ? 'Exit Studio' : 'Compare States'}
          </button>
        </div>
      ) : (
        <div className="rgmx-ed-state-row">
          <span className="rgmx-ed-scope-pill" title="Current style target">
            {activeClassObj ? `.${activeClassObj.name}` : `#${node.id}`} · {activeBreakpoint}
          </span>
          <button
            type="button"
            className={`rgmx-hs-compare-btn ${stateStudioId === elementId ? 'is-active' : ''}`}
            onClick={() => {
              if (stateStudioId === elementId) {
                setStateStudioId(null);
              } else {
                setActivePseudo(':hover');
                setStateStudioId(elementId);
              }
            }}
            title="Open Framer-style side-by-side Hover & State Studio"
          >
            {stateStudioId === elementId ? 'Exit Studio' : 'Compare States'}
          </button>
        </div>
      )}

      {chipMenu && (
        <div
          className="rgmx-ctx-menu"
          style={{
            top: Math.max(8, Math.min(chipMenu.y, window.innerHeight - 220)),
            left: Math.max(8, Math.min(chipMenu.x, window.innerWidth - 230)),
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="rgmx-ctx-menu__head">
            <span>.{chipMenu.clsName}</span>
            <code>{chipMenuCls?.locked ? 'locked' : 'class'}</code>
          </div>
          {chipMenuCls && (
            <>
              <button type="button" onClick={() => { setActiveClassId(chipMenuCls.id); setChipMenu(null); }}>
                <span>Edit Class Styles</span>
              </button>
              <button type="button" onClick={() => { handleRenameClass(chipMenu.clsName); setChipMenu(null); }}>
                <span>Rename Class</span>
              </button>
              <button type="button" onClick={() => { handleDuplicateClass(chipMenu.clsName); setChipMenu(null); }}>
                <span>Duplicate Class</span>
              </button>
              <button type="button" onClick={() => { toggleLockGlobalClass(chipMenuCls.id); setChipMenu(null); }}>
                <span>{chipMenuCls.locked ? 'Unlock Class' : 'Lock Class'}</span>
              </button>
              <div className="rgmx-ctx-menu__sep" />
            </>
          )}
          <button type="button" onClick={() => { detachGlobalClass(elementId, chipMenu.clsName); setChipMenu(null); }}>
            <span>Remove from Element</span>
          </button>
          {chipMenuCls && (
            <button
              type="button"
              className="is-danger"
              onClick={() => {
                if (window.confirm(`Delete global class ".${chipMenu.clsName}" permanently?`)) {
                  deleteGlobalClass(chipMenuCls.id);
                }
                setChipMenu(null);
              }}
            >
              <span>Delete Class Globally</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
