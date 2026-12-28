import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CaretDownIcon, FileTextIcon } from '@radix-ui/react-icons';
import type { RagnamoxApiClient } from '@shared/apiClient';
import { useEditorStore } from '../store/useEditorStore';
import { IconExternal } from './EditorIcons';
import { SearchInput } from '../controls/SearchInput';

interface SwitcherItem {
  id: number;
  title: string;
  postType: string;
  postTypeLabel: string;
  templateType?: string;
  status: string;
  editUrl: string;
  viewUrl: string;
}

interface PageSwitcherProps {
  open: boolean;
  client: RagnamoxApiClient;
  onToggle: () => void;
  onClose: () => void;
  onNotify: (kind: 'ok' | 'error', text: string) => void;
}

type FilterKey = 'all' | 'page' | 'ragnamox_template' | 'post' | 'cpt';

const FILTERS: Array<{ id: FilterKey; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'page', label: 'Pages' },
  { id: 'ragnamox_template', label: 'Templates' },
  { id: 'post', label: 'Posts' },
  { id: 'cpt', label: 'CPTs' },
];

export function PageSwitcher({ open, client, onToggle, onClose, onNotify }: PageSwitcherProps) {
  const pageId = useEditorStore((s) => s.pageId);
  const pageTitle = useEditorStore((s) => s.pageTitle);
  const dirty = useEditorStore((s) => s.dirty);
  const [items, setItems] = useState<SwitcherItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [newTitle, setNewTitle] = useState('');
  const [creating, setCreating] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const loadItems = useCallback(async (query: string) => {
    setLoading(true);
    try {
      const qs = query.trim() !== '' ? `?search=${encodeURIComponent(query.trim())}` : '';
      const res = await client.get<{ items: SwitcherItem[] }>(`/pages${qs}`);
      setItems(res.items ?? []);
    } catch {
      setItems([]);
      onNotify('error', 'Failed to load pages list.');
    } finally {
      setLoading(false);
    }
  }, [client, onNotify]);

  useEffect(() => {
    if (!open) return;
    setSearch('');
    void loadItems('');
    window.setTimeout(() => searchRef.current?.focus(), 20);
  }, [open, loadItems]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  const hasCpts = useMemo(
    () => items.some((it) => it.postType !== 'page' && it.postType !== 'post' && it.postType !== 'ragnamox_template'),
    [items],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (filter === 'cpt') {
        if (it.postType === 'page' || it.postType === 'post' || it.postType === 'ragnamox_template') return false;
      } else if (filter !== 'all' && it.postType !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        it.title.toLowerCase().includes(q)
        || it.postTypeLabel.toLowerCase().includes(q)
        || (it.templateType ?? '').toLowerCase().includes(q)
        || String(it.id).includes(q)
      );
    });
  }, [items, filter, search]);

  const navigateTo = (url: string, targetId: number) => {
    if (targetId === pageId) {
      onClose();
      return;
    }
    if (dirty && !window.confirm('You have unsaved changes. Switch page anyway?')) {
      return;
    }
    window.location.href = url;
  };

  const handleQuickCreate = async () => {
    const clean = newTitle.trim();
    if (!clean) return;
    if (dirty && !window.confirm('You have unsaved changes. Create and switch to new page anyway?')) {
      return;
    }
    setCreating(true);
    try {
      const targetType = filter === 'post' ? 'post' : filter === 'ragnamox_template' ? 'ragnamox_template' : 'page';
      const res = await client.post<{ id: number; editUrl: string }>('/pages', {
        title: clean,
        postType: targetType,
      });
      setNewTitle('');
      window.location.href = res.editUrl;
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to create page.');
      setCreating(false);
    }
  };

  return (
    <div ref={rootRef} className="rgmx-ps-root">
      <button
        type="button"
        className={`rgmx-ps-trigger ${open ? 'is-open' : ''}`}
        onClick={onToggle}
        title="Switch page / template directly"
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <FileTextIcon width={13} height={13} aria-hidden style={{ flexShrink: 0, opacity: 0.78 }} />
        <span className="rgmx-ps-trigger__title">{pageTitle || 'Untitled'}</span>
        <span className="rgmx-ps-trigger__caret" aria-hidden="true" style={{ display: 'inline-flex' }}><CaretDownIcon width={12} height={12} /></span>
      </button>

      {open && (
        <div className="rgmx-ps-panel" role="dialog" aria-label="Switch page">
          <div className="rgmx-ps-search-row">
            <SearchInput
              inputRef={searchRef}
              value={search}
              onValueChange={setSearch}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && search.trim() !== '') {
                  void loadItems(search);
                }
              }}
              placeholder="Search pages, templates, posts..."
            />
          </div>

          <div className="rgmx-ps-filters">
            {FILTERS.filter((f) => f.id !== 'cpt' || hasCpts).map((f) => (
              <button
                key={f.id}
                type="button"
                className={`rgmx-ps-chip ${filter === f.id ? 'is-active' : ''}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="rgmx-ps-list" role="listbox">
            {loading && items.length === 0 ? (
              <div className="rgmx-ps-empty">Loading pages...</div>
            ) : filtered.length === 0 ? (
              <div className="rgmx-ps-empty">
                No matching items.
                {search.trim() !== '' && (
                  <button type="button" className="rgmx-ed-btn" style={{ marginLeft: 6 }} onClick={() => void loadItems(search)}>
                    Search server
                  </button>
                )}
              </div>
            ) : (
              filtered.map((item) => {
                const isCurrent = item.id === pageId;
                return (
                  <div
                    key={item.id}
                    role="option"
                    aria-selected={isCurrent}
                    className={`rgmx-ps-item ${isCurrent ? 'is-current' : ''}`}
                  >
                    <button
                      type="button"
                      className="rgmx-ps-item__main"
                      onClick={() => navigateTo(item.editUrl, item.id)}
                    >
                      <span className="rgmx-ps-item__title">{item.title}</span>
                      <span className="rgmx-ps-item__meta">
                        <span className="rgmx-ps-badge">{item.templateType || item.postTypeLabel}</span>
                        {item.status !== 'publish' && (
                          <span className="rgmx-ps-status">{item.status}</span>
                        )}
                        <span className="rgmx-ps-id">#{item.id}</span>
                      </span>
                    </button>
                    <a
                      href={item.viewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rgmx-ps-item__ext"
                      title="Open live page"
                      aria-label={`Open ${item.title}`}
                    >
                      <IconExternal size={12} />
                    </a>
                  </div>
                );
              })
            )}
          </div>

          <div className="rgmx-ps-footer">
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleQuickCreate();
                }
              }}
              placeholder={filter === 'post' ? 'New post title...' : filter === 'ragnamox_template' ? 'New template title...' : 'New page title...'}
            />
            <button
              type="button"
              className="rgmx-ed-btn rgmx-ed-btn--primary"
              disabled={creating || !newTitle.trim()}
              onClick={() => void handleQuickCreate()}
            >
              {creating ? '...' : '+ New'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
