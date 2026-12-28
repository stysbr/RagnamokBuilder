import type { CustomAttributeItem } from '@shared/element';

interface CustomAttributesControlProps {
  attributes: CustomAttributeItem[];
  onChange: (next: CustomAttributeItem[]) => void;
}

export function CustomAttributesControl({ attributes, onChange }: CustomAttributesControlProps) {
  const addAttr = () => onChange([...attributes, { name: 'data-state', value: 'active' }]);

  const updateAt = (idx: number, patch: Partial<CustomAttributeItem>) => {
    onChange(attributes.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const removeAt = (idx: number) => {
    onChange(attributes.filter((_, i) => i !== idx));
  };

  return (
    <div className="rgmx-ed-section-box">
      <div className="rgmx-ed-panel-header">
        <span>Custom Attributes ({attributes.length})</span>
        <button type="button" className="rgmx-ed-btn" onClick={addAttr}>+ Attr</button>
      </div>
      {attributes.map((attr, idx) => (
        <div key={idx} className="rgmx-ed-row" style={{ marginBottom: '4px' }}>
          <input value={attr.name} placeholder="data-*" onChange={(e) => updateAt(idx, { name: e.target.value })} />
          <input value={attr.value} placeholder="value" onChange={(e) => updateAt(idx, { value: e.target.value })} />
          <button type="button" className="rgmx-ed-btn" onClick={() => removeAt(idx)}>×</button>
        </div>
      ))}
    </div>
  );
}
