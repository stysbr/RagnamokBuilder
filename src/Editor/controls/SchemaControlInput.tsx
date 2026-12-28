import type { ElementControlSchema } from '@shared/element';
import { DynamicDataPicker } from './DynamicDataPicker';

interface SchemaControlInputProps {
  fieldKey: string;
  control: ElementControlSchema;
  value: unknown;
  onChange: (val: unknown) => void;
  onPickMedia?: () => void;
}

export function SchemaControlInput({ fieldKey, control, value, onChange, onPickMedia }: SchemaControlInputProps) {
  const str = typeof value === 'string' || typeof value === 'number' ? String(value) : '';

  if (control.type === 'select' && Array.isArray(control.options)) {
    return (
      <select value={str} onChange={(e) => onChange(e.target.value)}>
        <option value="">Default</option>
        {control.options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    );
  }

  if (control.type === 'toggle' || control.type === 'checkbox') {
    return (
      <input
        type="checkbox"
        style={{ width: 'auto' }}
        checked={Boolean(value)}
        onChange={(e) => onChange(e.target.checked)}
      />
    );
  }

  if (control.type === 'number') {
    return (
      <input
        type="number"
        value={str}
        onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
      />
    );
  }

  if (control.type === 'code' || control.type === 'textarea' || fieldKey === 'html' || fieldKey === 'css' || fieldKey === 'js' || fieldKey === 'svg') {
    const isCode = control.type === 'code' || fieldKey === 'html' || fieldKey === 'css' || fieldKey === 'js' || fieldKey === 'svg';
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <textarea
          rows={control.type === 'code' || fieldKey === 'html' || fieldKey === 'svg' ? 6 : 3}
          className={isCode ? 'rgmx-ed-mono' : undefined}
          value={str}
          onChange={(e) => onChange(e.target.value)}
        />
        {!isCode && (
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <DynamicDataPicker onInsert={(token) => onChange(str ? `${str} ${token}` : token)} />
          </div>
        )}
      </div>
    );
  }

  if (control.type === 'image' || control.type === 'media' || fieldKey === 'src') {
    return (
      <div style={{ display: 'flex', gap: 5 }}>
        <input value={str} placeholder="https://..." onChange={(e) => onChange(e.target.value)} style={{ flex: 1 }} />
        <DynamicDataPicker onInsert={(token) => onChange(token)} />
        {onPickMedia && (
          <button type="button" className="rgmx-ed-btn" onClick={onPickMedia} title="Choose from Media Library">
            Media
          </button>
        )}
      </div>
    );
  }

  if (control.type === 'json' || control.type === 'repeater') {
    const jsonStr = typeof value === 'string' ? value : value !== undefined ? JSON.stringify(value, null, 2) : '';
    return (
      <textarea
        rows={4}
        className="rgmx-ed-mono"
        placeholder='{"key": "value"}'
        value={jsonStr}
        onChange={(e) => {
          const raw = e.target.value;
          try {
            onChange(raw.trim() === '' ? undefined : JSON.parse(raw));
          } catch {
            onChange(raw);
          }
        }}
      />
    );
  }

  return (
    <div style={{ display: 'flex', gap: 5 }}>
      <input
        value={str}
        placeholder={typeof control.default === 'string' ? control.default : ''}
        onChange={(e) => onChange(e.target.value)}
        style={{ flex: 1 }}
      />
      <DynamicDataPicker onInsert={(token) => onChange(str ? `${str} ${token}` : token)} />
    </div>
  );
}
