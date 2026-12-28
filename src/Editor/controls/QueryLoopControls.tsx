import { useId } from 'react';
import { useEditorStore } from '../store/useEditorStore';

interface QueryLoopControlsProps {
  hasLoop: boolean;
  query: Record<string, unknown>;
  onUpdateSettings: (patch: Record<string, unknown>) => void;
}

export function QueryLoopControls({ hasLoop, query, onUpdateSettings }: QueryLoopControlsProps) {
  const cptSchema = useEditorStore((s) => s.cptSchema);
  const metaListId = useId();
  const selectedPostType = typeof query.post_type === 'string' && query.post_type !== '' ? query.post_type : 'post';
  const selectedTax = typeof query.taxonomy === 'string' ? query.taxonomy : '';
  const postTypeObj = cptSchema.postTypes.find((pt) => pt.name === selectedPostType);
  const availableTaxonomies = postTypeObj
    ? postTypeObj.taxonomies
    : Array.from(
        new Map(
          cptSchema.postTypes.flatMap((pt) => pt.taxonomies.map((t) => [t.name, t] as const)),
        ).values(),
      );

  return (
    <div className="rgmx-ed-ctrl" style={{ borderTop: '1px solid var(--rgmx-ui-border)', paddingTop: 10, marginTop: 6 }}>
      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600 }}>
        <input
          type="checkbox"
          style={{ width: 'auto' }}
          checked={hasLoop}
          onChange={(e) => onUpdateSettings({ _hasLoop: e.target.checked })}
        />
        Enable Query Loop
      </label>
      {hasLoop && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
          <div className="rgmx-ed-row">
            <label className="rgmx-ed-ctrl" style={{ flex: 1 }}>
              <span>Post Type</span>
              {cptSchema.postTypes.length > 0 ? (
                <select
                  value={selectedPostType}
                  onChange={(e) => onUpdateSettings({ _query: { ...query, post_type: e.target.value, taxonomy: '', term: '' } })}
                >
                  {!cptSchema.postTypes.some((pt) => pt.name === selectedPostType) && (
                    <option value={selectedPostType}>{selectedPostType}</option>
                  )}
                  {cptSchema.postTypes.map((pt) => (
                    <option key={pt.name} value={pt.name}>
                      {pt.label} ({pt.name})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={selectedPostType}
                  onChange={(e) => onUpdateSettings({ _query: { ...query, post_type: e.target.value } })}
                />
              )}
            </label>
            <label className="rgmx-ed-ctrl" style={{ width: 72 }}>
              <span>Limit</span>
              <input
                type="number"
                value={typeof query.posts_per_page === 'number' ? query.posts_per_page : 6}
                onChange={(e) => onUpdateSettings({ _query: { ...query, posts_per_page: Number(e.target.value) || 6 } })}
              />
            </label>
          </div>
          <div className="rgmx-ed-row">
            <label className="rgmx-ed-ctrl" style={{ flex: 1 }}>
              <span>Order By</span>
              <select
                value={typeof query.orderby === 'string' ? query.orderby : 'date'}
                onChange={(e) => onUpdateSettings({ _query: { ...query, orderby: e.target.value } })}
              >
                <option value="date">Date</option>
                <option value="title">Title</option>
                <option value="menu_order">Menu Order</option>
                <option value="rand">Random</option>
                <option value="modified">Modified</option>
              </select>
            </label>
            <label className="rgmx-ed-ctrl" style={{ width: 78 }}>
              <span>Order</span>
              <select
                value={typeof query.order === 'string' ? query.order : 'DESC'}
                onChange={(e) => onUpdateSettings({ _query: { ...query, order: e.target.value } })}
              >
                <option value="DESC">DESC</option>
                <option value="ASC">ASC</option>
              </select>
            </label>
            <label className="rgmx-ed-ctrl" style={{ width: 64 }}>
              <span>Offset</span>
              <input
                type="number"
                min={0}
                value={typeof query.offset === 'number' ? query.offset : 0}
                onChange={(e) => onUpdateSettings({ _query: { ...query, offset: Math.max(0, Number(e.target.value) || 0) } })}
              />
            </label>
          </div>
          <div className="rgmx-ed-row">
            <label className="rgmx-ed-ctrl" style={{ flex: 1 }}>
              <span>Taxonomy</span>
              {availableTaxonomies.length > 0 ? (
                <select
                  value={selectedTax}
                  onChange={(e) => onUpdateSettings({ _query: { ...query, taxonomy: e.target.value } })}
                >
                  <option value="">None</option>
                  {selectedTax !== '' && !availableTaxonomies.some((t) => t.name === selectedTax) && (
                    <option value={selectedTax}>{selectedTax}</option>
                  )}
                  {availableTaxonomies.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.label} ({t.name})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  placeholder="category / product_cat"
                  value={selectedTax}
                  onChange={(e) => onUpdateSettings({ _query: { ...query, taxonomy: e.target.value } })}
                />
              )}
            </label>
            <label className="rgmx-ed-ctrl" style={{ flex: 1 }}>
              <span>Term Slug(s)</span>
              <input
                placeholder="news, featured"
                value={typeof query.term === 'string' ? query.term : ''}
                onChange={(e) => onUpdateSettings({ _query: { ...query, term: e.target.value } })}
              />
            </label>
          </div>
          <div className="rgmx-ed-row">
            <label className="rgmx-ed-ctrl" style={{ flex: 1 }}>
              <span>Meta Key</span>
              <input
                list={cptSchema.customFields.length > 0 ? metaListId : undefined}
                placeholder="featured"
                value={typeof query.meta_key === 'string' ? query.meta_key : ''}
                onChange={(e) => onUpdateSettings({ _query: { ...query, meta_key: e.target.value } })}
              />
              {cptSchema.customFields.length > 0 && (
                <datalist id={metaListId}>
                  {cptSchema.customFields.map((cf) => (
                    <option key={cf.key} value={cf.key}>{cf.label}</option>
                  ))}
                </datalist>
              )}
            </label>
            <label className="rgmx-ed-ctrl" style={{ flex: 1 }}>
              <span>Meta Value</span>
              <input
                placeholder="yes"
                value={typeof query.meta_value === 'string' ? query.meta_value : ''}
                onChange={(e) => onUpdateSettings({ _query: { ...query, meta_value: e.target.value } })}
              />
            </label>
          </div>
          <label className="rgmx-ed-ctrl">
            <span>Empty State Text</span>
            <input
              placeholder="No items found."
              value={typeof query.empty_text === 'string' ? query.empty_text : ''}
              onChange={(e) => onUpdateSettings({ _query: { ...query, empty_text: e.target.value } })}
            />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
            <input
              type="checkbox"
              style={{ width: 'auto' }}
              checked={Boolean(query.paginate)}
              onChange={(e) => onUpdateSettings({ _query: { ...query, paginate: e.target.checked } })}
            />
            Enable Pagination (keep found_rows)
          </label>
        </div>
      )}
    </div>
  );
}
