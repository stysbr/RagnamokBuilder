import { useId } from 'react';
import { useEditorStore } from '../store/useEditorStore';
import { AccordionGroup } from './AccordionGroup';

export interface ConditionRule {
  id: string;
  type:
    | 'user_logged_in'
    | 'user_role'
    | 'post_type'
    | 'is_home'
    | 'is_single'
    | 'is_page'
    | 'is_archive'
    | 'custom_field'
    | 'woo_in_stock'
    | 'woo_on_sale';
  operator: 'is' | 'is_not';
  key?: string;
  value?: string;
}

export interface ElementConditionsConfig {
  logic: 'and' | 'or';
  rules: ConditionRule[];
}

interface ConditionsControlProps {
  value: unknown;
  onChange: (next: ElementConditionsConfig | undefined) => void;
}

const NEED_VALUE = new Set<ConditionRule['type']>(['user_role', 'post_type', 'custom_field']);

export function ConditionsControl({ value, onChange }: ConditionsControlProps) {
  const cptSchema = useEditorStore((s) => s.cptSchema);
  const metaListId = useId();
  const cfg: ElementConditionsConfig =
    value && typeof value === 'object'
      ? {
          logic: (value as ElementConditionsConfig).logic === 'or' ? 'or' : 'and',
          rules: Array.isArray((value as ElementConditionsConfig).rules) ? (value as ElementConditionsConfig).rules : [],
        }
      : { logic: 'and', rules: [] };

  const addRule = () => {
    const nextRule: ConditionRule = {
      id: `cnd_${Math.random().toString(16).slice(2, 7)}`,
      type: 'user_logged_in',
      operator: 'is',
    };
    onChange({ ...cfg, rules: [...cfg.rules, nextRule] });
  };

  const patchRule = (id: string, patch: Partial<ConditionRule>) => {
    onChange({ ...cfg, rules: cfg.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)) });
  };

  const removeRule = (id: string) => {
    const rules = cfg.rules.filter((r) => r.id !== id);
    onChange(rules.length === 0 ? undefined : { ...cfg, rules });
  };

  return (
    <AccordionGroup
      title={`Conditions (${cfg.rules.length})`}
      hasActive={cfg.rules.length > 0}
      scope="id"
      onResetGroup={cfg.rules.length > 0 ? () => onChange(undefined) : undefined}
    >
      <div className="rgmx-ed-row" style={{ justifyContent: 'space-between' }}>
        <select value={cfg.logic} onChange={(e) => onChange({ ...cfg, logic: e.target.value === 'or' ? 'or' : 'and' })} style={{ width: 96 }}>
          <option value="and">Match ALL (AND)</option>
          <option value="or">Match ANY (OR)</option>
        </select>
        <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={addRule}>+ Rule</button>
      </div>

      {cfg.rules.length === 0 ? (
        <p className="rgmx-ed-muted" style={{ padding: '4px 0 0', margin: 0 }}>Always visible. Add a rule to conditionally show/hide this element.</p>
      ) : (
        cfg.rules.map((rule) => (
          <div key={rule.id} className="rgmx-ed-section-box" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div className="rgmx-ed-row">
              <select
                value={rule.type}
                onChange={(e) => {
                  const nextType = e.target.value as ConditionRule['type'];
                  patchRule(rule.id, {
                    type: nextType,
                    key: nextType === 'custom_field' ? (rule.key ?? '') : undefined,
                    value: NEED_VALUE.has(nextType) && nextType === rule.type ? rule.value : undefined,
                  });
                }}
                style={{ flex: 1 }}
              >
                <option value="user_logged_in">User Logged In</option>
                <option value="user_role">User Role</option>
                <option value="post_type">Post Type</option>
                <option value="is_home">Is Front / Home</option>
                <option value="is_single">Is Singular Post</option>
                <option value="is_page">Is Page</option>
                <option value="is_archive">Is Archive</option>
                <option value="custom_field">Custom Field (Meta)</option>
                <option value="woo_in_stock">Woo In Stock</option>
                <option value="woo_on_sale">Woo On Sale</option>
              </select>
              <select value={rule.operator} onChange={(e) => patchRule(rule.id, { operator: e.target.value === 'is_not' ? 'is_not' : 'is' })} style={{ width: 68 }}>
                <option value="is">is</option>
                <option value="is_not">is not</option>
              </select>
              <button type="button" className="rgmx-ed-reset-btn" onClick={() => removeRule(rule.id)} title="Remove rule">×</button>
            </div>
            {rule.type === 'custom_field' && (
              <>
                <input
                  className="rgmx-ed-mono"
                  list={cptSchema.customFields.length > 0 ? metaListId : undefined}
                  placeholder="Meta key (non-underscore)"
                  value={rule.key ?? ''}
                  onChange={(e) => patchRule(rule.id, { key: e.target.value })}
                />
                {cptSchema.customFields.length > 0 && (
                  <datalist id={metaListId}>
                    {cptSchema.customFields.map((cf) => (
                      <option key={cf.key} value={cf.key}>{cf.label}</option>
                    ))}
                  </datalist>
                )}
              </>
            )}
            {rule.type === 'post_type' && cptSchema.postTypes.length > 0 ? (
              <select
                value={rule.value ?? ''}
                onChange={(e) => patchRule(rule.id, { value: e.target.value })}
              >
                <option value="">Select post type...</option>
                {rule.value && !cptSchema.postTypes.some((pt) => pt.name === rule.value) && (
                  <option value={rule.value}>{rule.value}</option>
                )}
                {cptSchema.postTypes.map((pt) => (
                  <option key={pt.name} value={pt.name}>
                    {pt.label} ({pt.name})
                  </option>
                ))}
              </select>
            ) : (
              NEED_VALUE.has(rule.type) && (
                <input
                  className="rgmx-ed-mono"
                  placeholder={rule.type === 'user_role' ? 'administrator / customer' : rule.type === 'post_type' ? 'page / product' : 'Expected value (optional)'}
                  value={rule.value ?? ''}
                  onChange={(e) => patchRule(rule.id, { value: e.target.value })}
                />
              )
            )}
          </div>
        ))
      )}
    </AccordionGroup>
  );
}
