import { AccordionGroup } from './AccordionGroup';

export interface ElementInteractionRule {
  id: string;
  trigger: 'click' | 'mouseenter' | 'mouseleave' | 'scroll_into_view';
  action: 'toggle_class' | 'add_class' | 'remove_class' | 'toggle_display' | 'show' | 'hide' | 'toggle_attribute' | 'scroll_to';
  target: string;
  value?: string;
}

interface InteractionsControlProps {
  value: unknown;
  onChange: (next: ElementInteractionRule[] | undefined) => void;
}

export function InteractionsControl({ value, onChange }: InteractionsControlProps) {
  const list: ElementInteractionRule[] = Array.isArray(value) ? value : [];

  const addRule = () => {
    onChange([
      ...list,
      {
        id: `int_${Math.random().toString(16).slice(2, 7)}`,
        trigger: 'click',
        action: 'toggle_class',
        target: 'self',
        value: 'is-active',
      },
    ]);
  };

  const patchRule = (id: string, patch: Partial<ElementInteractionRule>) => {
    onChange(list.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeRule = (id: string) => {
    const next = list.filter((r) => r.id !== id);
    onChange(next.length === 0 ? undefined : next);
  };

  return (
    <AccordionGroup
      title={`Interactions (${list.length})`}
      hasActive={list.length > 0}
      scope="id"
      onResetGroup={list.length > 0 ? () => onChange(undefined) : undefined}
    >
      <div className="rgmx-ed-row" style={{ justifyContent: 'space-between' }}>
        <span className="rgmx-ed-scope-pill">DOM event actions</span>
        <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={addRule}>+ Action</button>
      </div>

      {list.length === 0 ? (
        <p className="rgmx-ed-muted" style={{ padding: '4px 0 0', margin: 0 }}>Trigger class toggles, show/hide, attribute toggles, or smooth scroll on DOM events.</p>
      ) : (
        list.map((rule) => (
          <div key={rule.id} className="rgmx-ed-section-box" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div className="rgmx-ed-row">
              <select value={rule.trigger} onChange={(e) => patchRule(rule.id, { trigger: e.target.value as ElementInteractionRule['trigger'] })} style={{ flex: 1 }}>
                <option value="click">On Click</option>
                <option value="mouseenter">Mouse Enter</option>
                <option value="mouseleave">Mouse Leave</option>
                <option value="scroll_into_view">Scroll Into View</option>
              </select>
              <button type="button" className="rgmx-ed-reset-btn" onClick={() => removeRule(rule.id)} title="Delete interaction">×</button>
            </div>
            <select value={rule.action} onChange={(e) => patchRule(rule.id, { action: e.target.value as ElementInteractionRule['action'] })}>
              <option value="toggle_class">Toggle Class</option>
              <option value="add_class">Add Class</option>
              <option value="remove_class">Remove Class</option>
              <option value="toggle_display">Toggle Show / Hide</option>
              <option value="show">Show Element</option>
              <option value="hide">Hide Element</option>
              <option value="toggle_attribute">Toggle Attribute</option>
              <option value="scroll_to">Smooth Scroll To</option>
            </select>
            <input
              className="rgmx-ed-mono"
              placeholder="Target: self | #rgmx_id | .panel"
              value={rule.target}
              onChange={(e) => patchRule(rule.id, { target: e.target.value })}
            />
            {(rule.action.includes('class') || rule.action === 'toggle_attribute') && (
              <input
                className="rgmx-ed-mono"
                placeholder={rule.action === 'toggle_attribute' ? 'aria-expanded' : 'is-active'}
                value={rule.value ?? ''}
                onChange={(e) => patchRule(rule.id, { value: e.target.value })}
              />
            )}
          </div>
        ))
      )}
    </AccordionGroup>
  );
}
