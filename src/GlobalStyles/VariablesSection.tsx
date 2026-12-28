import { useState } from 'react';
import type { CssVariableItem } from '@shared/style';

interface VariablesSectionProps {
  variables: CssVariableItem[];
  onChange: (next: CssVariableItem[]) => void;
  onRenamePropagate: (oldName: string, newName: string) => Promise<void>;
  unusedNames?: string[];
}

export function VariablesSection({ variables, onChange, onRenamePropagate, unusedNames = [] }: VariablesSectionProps) {
  const unusedSet = new Set(unusedNames);
  const [name, setName] = useState('');
  const [value, setValue] = useState('');
  const [category, setCategory] = useState('color');
  const [renamingOld, setRenamingOld] = useState<string | null>(null);
  const [renamingNew, setRenamingNew] = useState('');

  const addVariable = () => {
    const raw = name.trim();
    if (!raw || !value.trim()) return;
    const normalized = raw.startsWith('--') ? raw : `--${raw}`;
    const id = normalized.replace(/^--/, '').replace(/[^a-z0-9_-]/gi, '-');
    const exists = variables.some((v) => v.name === normalized);
    if (exists) {
      onChange(variables.map((v) => (v.name === normalized ? { ...v, value: value.trim(), category } : v)));
    } else {
      onChange([...variables, { id, name: normalized, value: value.trim(), category }]);
    }
    setName('');
    setValue('');
  };

  const updateVar = (idx: number, patch: Partial<CssVariableItem>) => {
    onChange(variables.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  };

  const removeVar = (idx: number) => {
    onChange(variables.filter((_, i) => i !== idx));
  };

  const commitRename = async () => {
    if (!renamingOld || !renamingNew.trim()) return;
    await onRenamePropagate(renamingOld, renamingNew.trim());
    setRenamingOld(null);
    setRenamingNew('');
  };

  return (
    <div className="rgmx-gs-section">
      <h2>CSS Variables / Design Tokens ({variables.length})</h2>
      <p className="rgmx-gs-sub">Tokens compiled to <code>:root</code>. Use <code>var(--token)</code> across classes, elements, and MCP prompts.</p>

      <div className="rgmx-gs-add-row">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="--space-lg" className="rgmx-gs-mono" />
        <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="2rem / #3b82f6" className="rgmx-gs-mono" />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="color">color</option>
          <option value="layout">layout</option>
          <option value="spacing">spacing</option>
          <option value="typography">typography</option>
        </select>
        <button type="button" className="rgmx-gs-btn rgmx-gs-btn--primary" onClick={addVariable}>+ Add</button>
      </div>

      <div className="rgmx-gs-list">
        {variables.map((v, idx) => (
          <div key={`${v.name}-${idx}`} className="rgmx-gs-item-row">
            {renamingOld === v.name ? (
              <>
                <input value={renamingNew} onChange={(e) => setRenamingNew(e.target.value)} className="rgmx-gs-mono" placeholder="--new-name" />
                <button type="button" className="rgmx-gs-btn rgmx-gs-btn--primary" onClick={() => void commitRename()}>Propagate</button>
                <button type="button" className="rgmx-gs-btn" onClick={() => setRenamingOld(null)}>Cancel</button>
              </>
            ) : (
              <>
                <code className="rgmx-gs-token-name" title={unusedSet.has(v.name) ? 'Unused variable (not found in scanned pages/classes/theme styles)' : undefined}>
                  {v.name}{unusedSet.has(v.name) ? ' *' : ''}
                </code>
                <input value={v.value} onChange={(e) => updateVar(idx, { value: e.target.value })} className="rgmx-gs-mono" />
                <select value={v.category} onChange={(e) => updateVar(idx, { category: e.target.value })}>
                  <option value="color">color</option>
                  <option value="layout">layout</option>
                  <option value="spacing">spacing</option>
                  <option value="typography">typography</option>
                  <option value="general">general</option>
                </select>
                <button
                  type="button"
                  className="rgmx-gs-btn"
                  title="Rename & propagate var(--old) across site"
                  onClick={() => {
                    setRenamingOld(v.name);
                    setRenamingNew(v.name);
                  }}
                >
                  Rename
                </button>
                <button type="button" className="rgmx-gs-icon-del" onClick={() => removeVar(idx)} title="Delete variable">×</button>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
