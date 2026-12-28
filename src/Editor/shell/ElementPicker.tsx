import { useMemo, useState } from 'react';
import { ViewGridIcon } from '@radix-ui/react-icons';
import type { ElementSchema } from '@shared/element';
import { ElementIcon } from './ElementIcon';
import { SearchInput } from '../controls/SearchInput';

interface ElementPickerProps {
  schemas: ElementSchema[];
  onInsert: (schema: ElementSchema) => void;
}

const CATEGORY_ORDER = ['layout', 'basic', 'code', 'interactive', 'navigation', 'form', 'wordpress', 'woocommerce'];

export function ElementPicker({ schemas, onInsert }: ElementPickerProps) {
  const [query, setQuery] = useState('');
  const [iconOnly, setIconOnly] = useState(false);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = schemas.filter(
      (s) => !q || s.label.toLowerCase().includes(q) || s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q),
    );
    const map = new Map<string, ElementSchema[]>();
    for (const s of filtered) {
      const cat = s.category || 'general';
      const list = map.get(cat) ?? [];
      list.push(s);
      map.set(cat, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      const ia = CATEGORY_ORDER.indexOf(a);
      const ib = CATEGORY_ORDER.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }, [schemas, query]);

  return (
    <div className="rgmx-ed-panel-body">
      <div className="rgmx-ed-picker-top">
        <SearchInput
          className="rgmx-ed-picker-search"
          value={query}
          onValueChange={setQuery}
          placeholder="Search elements..."
        />
        <button
          type="button"
          className={`rgmx-ed-icon-btn ${iconOnly ? 'is-active' : ''}`}
          onClick={() => setIconOnly((v) => !v)}
          title={iconOnly ? 'Show labels' : 'Icon only (Bricks compact)'}
          style={{ width: 30, flexShrink: 0 }}
        >
          <ViewGridIcon width={14} height={14} aria-hidden />
        </button>
      </div>

      {grouped.map(([cat, items]) => (
        <div key={cat} className="rgmx-ed-picker-group">
          <div className="rgmx-ed-picker-cat">{cat}</div>
          <div className={`rgmx-ed-el-grid ${iconOnly ? 'is-icon-only' : ''}`}>
            {items.map((schema) => (
              <button
                key={schema.name}
                type="button"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-rgmx-new-element', schema.name);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                className={`rgmx-ed-el-tile ${iconOnly ? 'is-icon-only' : ''}`}
                title={`${schema.label} — Click to insert or drag`}
                aria-label={schema.label}
                onClick={() => onInsert(schema)}
              >
                <ElementIcon name={schema.name} size={iconOnly ? 20 : 18} />
                {!iconOnly && <span className="rgmx-ed-el-tile__lbl">{schema.label}</span>}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
