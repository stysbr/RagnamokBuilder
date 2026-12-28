import type { ElementNode, ElementSchema } from '@shared/element';
import { QueryLoopControls } from './QueryLoopControls';
import { SchemaControlInput } from './SchemaControlInput';

interface SchemaContentControlsProps {
  node: ElementNode;
  schema?: ElementSchema;
  onUpdateSettings: (patch: Record<string, unknown>) => void;
}

declare global {
  interface Window {
    wp?: {
      media?: (opts: Record<string, unknown>) => {
        on: (event: string, cb: () => void) => void;
        open: () => void;
        state: () => { get: (name: string) => { first: () => { toJSON: () => { url?: string; alt?: string } } | undefined } };
      };
    };
  }
}

function humanLabel(key: string): string {
  return key
    .replace(/^_+/, '')
    .replace(/([A-Z])/g, ' $1')
    .replace(/_/g, ' ')
    .replace(/^\w/, (c) => c.toUpperCase());
}

export function SchemaContentControls({ node, schema, onUpdateSettings }: SchemaContentControlsProps) {
  const controls = schema?.controls ?? {};
  const entries = Object.entries(controls).filter(([k]) => !k.startsWith('_') && !(node.name === 'component' && k === 'props'));

  const pickMedia = (targetKey: string) => {
    const mediaFactory = window.wp?.media;
    if (!mediaFactory) return;
    const frame = mediaFactory({ title: 'Select Media', button: { text: 'Use Media' }, multiple: false });
    frame.on('select', () => {
      const first = frame.state().get('selection').first();
      const selected = first ? first.toJSON() : null;
      if (selected?.url) {
        onUpdateSettings({
          [targetKey]: selected.url,
          ...(targetKey === 'src' && selected.alt && !node.settings.alt ? { alt: selected.alt } : {}),
        });
      }
    });
    frame.open();
  };

  const hasLoop = Boolean(node.settings._hasLoop);
  const query = (typeof node.settings._query === 'object' && node.settings._query !== null
    ? node.settings._query
    : {}) as Record<string, unknown>;

  return (
    <>
      {entries.map(([key, ctrl]) => (
        <div key={key} className="rgmx-ed-ctrl">
          <span>{humanLabel(key)}</span>
          <SchemaControlInput
            fieldKey={key}
            control={ctrl}
            value={node.settings[key]}
            onChange={(val) => onUpdateSettings({ [key]: val })}
            onPickMedia={window.wp?.media ? () => pickMedia(key) : undefined}
          />
        </div>
      ))}

      {entries.length === 0 && (node.name === 'heading' || node.name === 'text' || node.name === 'button') && (
        <label className="rgmx-ed-ctrl">
          <span>Text</span>
          <textarea
            rows={4}
            value={typeof node.settings.text === 'string' ? node.settings.text : ''}
            onChange={(e) => onUpdateSettings({ text: e.target.value })}
          />
        </label>
      )}

      {node.name === 'button' && !('target' in controls) && (
        <label className="rgmx-ed-ctrl">
          <span>Link Target</span>
          <select
            value={typeof node.settings.target === 'string' ? node.settings.target : ''}
            onChange={(e) => onUpdateSettings({ target: e.target.value })}
          >
            <option value="">Same tab</option>
            <option value="_blank">New tab (_blank)</option>
          </select>
        </label>
      )}

      {node.name === 'code' && !('js' in controls) && (
        <label className="rgmx-ed-ctrl">
          <span>Scoped JS</span>
          <textarea
            rows={4}
            className="rgmx-ed-mono"
            value={typeof node.settings.js === 'string' ? node.settings.js : ''}
            onChange={(e) => onUpdateSettings({ js: e.target.value })}
          />
        </label>
      )}

      {schema?.nestable && (
        <QueryLoopControls hasLoop={hasLoop} query={query} onUpdateSettings={onUpdateSettings} />
      )}
    </>
  );
}
