import { useState } from 'react';
import type { ElementNode } from '@shared/element';
import type { RagnamoxApiClient } from '@shared/apiClient';
import { useEditorStore } from '../store/useEditorStore';
import { AccordionGroup } from './AccordionGroup';
import { IconComponent } from '../shell/EditorIcons';

interface ComponentInstanceControlsProps {
  node: ElementNode;
  client?: RagnamoxApiClient;
  onUpdateSettings: (patch: Record<string, unknown>) => void;
  onNotify?: (kind: 'ok' | 'error', text: string) => void;
}

export function ComponentInstanceControls({ node, client, onUpdateSettings, onNotify }: ComponentInstanceControlsProps) {
  const components = useEditorStore((s) => s.components);
  const enterComponentEdit = useEditorStore((s) => s.enterComponentEdit);
  const unlinkComponentInstance = useEditorStore((s) => s.unlinkComponentInstance);
  const upsertComponentLocal = useEditorStore((s) => s.upsertComponentLocal);
  const [newPropKey, setNewPropKey] = useState('');

  const componentId = typeof node.settings.component_id === 'string' ? node.settings.component_id : '';
  const master = components.find((c) => c.id === componentId) ?? null;
  const masterProps = Array.isArray(master?.properties) ? master.properties : [];
  const defaultByKey = new Map(masterProps.map((p) => [p.key, p.defaultValue ?? '']));
  const propValues = (node.settings.props && typeof node.settings.props === 'object'
    ? node.settings.props
    : {}) as Record<string, string>;

  const setPropVal = (key: string, val: string) => {
    onUpdateSettings({ props: { ...propValues, [key]: val } });
  };

  const addPropKey = async () => {
    const clean = newPropKey.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
    if (!clean) return;
    if (master && !masterProps.some((p) => p.key === clean)) {
      const updated = {
        ...master,
        properties: [...masterProps, { key: clean, label: clean, defaultValue: '' }],
      };
      upsertComponentLocal(updated);
      if (client) {
        try {
          await client.post('/components', { component: updated });
        } catch {
          onNotify?.('error', 'Prop added locally, server sync failed.');
        }
      }
    }
    setPropVal(clean, propValues[clean] ?? '');
    setNewPropKey('');
  };

  const allKeys = Array.from(
    new Set([
      ...masterProps.map((p) => p.key),
      ...Object.keys(propValues),
    ]),
  );

  return (
    <AccordionGroup title="Component Instance" hasActive={Boolean(master)} scope="id">
      <div className="rgmx-ed-ctrl">
        <span>Master Component</span>
        <select
          value={componentId}
          onChange={(e) => onUpdateSettings({ component_id: e.target.value })}
        >
          <option value="">Select component...</option>
          {components.map((c) => (
            <option key={c.id} value={c.id}>{c.name} ({c.id})</option>
          ))}
        </select>
      </div>

      {master && (
        <div className="rgmx-ed-row" style={{ gap: 6 }}>
          <button
            type="button"
            className="rgmx-ed-btn rgmx-ed-btn--primary"
            style={{ flex: 1 }}
            onClick={() => enterComponentEdit(master.id)}
            title="Edit master component (changes sync to all instances)"
          >
            <IconComponent size={13} />
            <span>Edit Master</span>
          </button>
          <button
            type="button"
            className="rgmx-ed-btn"
            onClick={() => unlinkComponentInstance(node.id)}
            title="Detach component back into normal editable elements"
          >
            Unlink
          </button>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 4 }}>
        <span style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--rgmx-ui-muted)' }}>
          Instance Props (<code>{'{{prop:key}}'}</code>)
        </span>
        {allKeys.map((k) => {
          const defVal = defaultByKey.get(k) ?? '';
          return (
            <label key={k} className="rgmx-ed-ctrl">
              <code style={{ color: 'var(--rgmx-ui-accent-text)', fontSize: 10 }}>{k}</code>
              <input
                value={typeof propValues[k] === 'string' ? propValues[k] : ''}
                placeholder={defVal || `Value for {{prop:${k}}}`}
                onChange={(e) => setPropVal(k, e.target.value)}
              />
            </label>
          );
        })}
        <div className="rgmx-ed-row">
          <input
            className="rgmx-ed-mono"
            value={newPropKey}
            onChange={(e) => setNewPropKey(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void addPropKey();
              }
            }}
            placeholder="New prop key (e.g. title)"
          />
          <button type="button" className="rgmx-ed-btn" onClick={() => void addPropKey()}>+ Prop</button>
        </div>
      </div>
    </AccordionGroup>
  );
}
