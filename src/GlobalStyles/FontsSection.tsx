import { useEffect, useMemo, useState } from 'react';
import { UploadIcon } from '@radix-ui/react-icons';
import type { CustomFontItem } from '@shared/style';
import {
  buildGoogleFontsCssUrl,
  defaultWeightsFor,
  detectLocalFontFormat,
  getCachedGoogleFonts,
  getNumericWeights,
  loadAllGoogleFonts,
  POPULAR_GOOGLE_FONTS,
  type GoogleFontMeta,
} from '@shared/googleFonts';

interface FontsSectionProps {
  fonts: CustomFontItem[];
  onChange: (next: CustomFontItem[]) => void;
}

const CATEGORIES: Array<{ id: 'all' | GoogleFontMeta['category']; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'sans', label: 'Sans' },
  { id: 'serif', label: 'Serif' },
  { id: 'display', label: 'Display' },
  { id: 'mono', label: 'Mono' },
];

const PAGE_STEP = 60;

export function FontsSection({ fonts, onChange }: FontsSectionProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | GoogleFontMeta['category']>('all');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_STEP);
  const [allCatalog, setAllCatalog] = useState<GoogleFontMeta[]>(() => getCachedGoogleFonts() ?? POPULAR_GOOGLE_FONTS);
  const [catalogLoaded, setCatalogLoaded] = useState(() => getCachedGoogleFonts() !== null);
  const [customFamily, setCustomFamily] = useState('');
  const [localFamily, setLocalFamily] = useState('');
  const [localSrc, setLocalSrc] = useState('');
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    let active = true;
    void loadAllGoogleFonts().then((list) => {
      if (!active) return;
      setAllCatalog(list);
      setCatalogLoaded(true);
    });
    return () => { active = false; };
  }, []);

  const catalogByFamily = useMemo(() => {
    const map = new Map<string, GoogleFontMeta>();
    for (const item of allCatalog) map.set(item.family.toLowerCase(), item);
    return map;
  }, [allCatalog]);

  const googleFonts = fonts.filter((f) => f.source === 'google');
  const localFonts = fonts.filter((f) => f.source !== 'google');
  const installedFamilies = new Set(googleFonts.map((f) => f.family.toLowerCase()));

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCatalog.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return item.family.toLowerCase().includes(q) || item.category.includes(q);
    });
  }, [allCatalog, category, search]);

  const visibleCatalog = filteredCatalog.slice(0, visibleLimit);
  const remainingCount = Math.max(0, filteredCatalog.length - visibleCatalog.length);
  const previewUrl = buildGoogleFontsCssUrl(googleFonts);

  const addGoogleFont = (family: string) => {
    const clean = family.trim();
    if (!clean || installedFamilies.has(clean.toLowerCase())) return;
    const meta = catalogByFamily.get(clean.toLowerCase());
    const defaults = defaultWeightsFor(meta?.variants);
    const item: CustomFontItem = {
      id: `gf_${clean.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      family: meta?.family ?? clean,
      weight: defaults[0] ?? '400',
      weights: defaults,
      style: 'normal',
      src: '',
      format: 'google',
      source: 'google',
    };
    onChange([...fonts, item]);
    setCustomFamily('');
  };

  const toggleWeight = (id: string, weight: string) => {
    onChange(
      fonts.map((f) => {
        if (f.id !== id) return f;
        const cur = new Set(f.weights && f.weights.length > 0 ? f.weights : [f.weight || '400']);
        if (cur.has(weight) && cur.size > 1) cur.delete(weight);
        else cur.add(weight);
        const sorted = Array.from(cur).sort((a, b) => Number(a) - Number(b));
        return { ...f, weights: sorted, weight: sorted[0] ?? '400' };
      }),
    );
  };

  const addLocalFont = () => {
    if (!localFamily.trim() || !localSrc.trim()) return;
    setUploadError('');
    onChange([
      ...fonts,
      {
        id: `lf_${Date.now()}`,
        family: localFamily.trim(),
        weight: '400',
        style: 'normal',
        src: localSrc.trim(),
        format: detectLocalFontFormat(localSrc.trim()),
        source: 'local',
      },
    ]);
    setLocalFamily('');
    setLocalSrc('');
  };

  const openFontUploader = () => {
    setUploadError('');
    const wpMedia = (
      window as unknown as {
        wp?: {
          media?: (opts: Record<string, unknown>) => {
            on: (event: string, cb: () => void) => void;
            open: () => void;
            state: () => {
              get: (key: string) => {
                first: () => { toJSON: () => { url?: string; filename?: string; title?: string } };
              };
            };
          };
        };
      }
    ).wp?.media;

    if (!wpMedia) {
      setUploadError('Media Library is unavailable. Paste a direct .woff2 URL instead.');
      return;
    }

    const frame = wpMedia({
      title: 'Upload or Select Custom Font (.woff2, .woff, .ttf, .otf)',
      button: { text: 'Use Font File' },
      multiple: false,
      library: { type: ['font/woff2', 'font/woff', 'font/ttf', 'font/otf'] },
    });

    frame.on('select', () => {
      const selected = frame.state().get('selection').first()?.toJSON();
      const url = typeof selected?.url === 'string' ? selected.url.trim() : '';
      if (!url) return;
      if (!/\.(woff2|woff|ttf|otf)(\?|#|$)/i.test(url)) {
        setUploadError('Please select a .woff2, .woff, .ttf, or .otf font file.');
        return;
      }
      setLocalSrc(url);
      if (!localFamily.trim()) {
        const rawName = (selected?.filename || selected?.title || '').replace(/\.(woff2|woff|ttf|otf)$/i, '');
        const cleanName = rawName
          .replace(/[-_]+/g, ' ')
          .trim()
          .replace(/\b\w/g, (c) => c.toUpperCase());
        if (cleanName) setLocalFamily(cleanName);
      }
    });

    frame.open();
  };

  const removeFont = (id: string) => onChange(fonts.filter((f) => f.id !== id));

  return (
    <div className="rgmx-gs-section">
      {previewUrl && <link rel="stylesheet" href={previewUrl} />}
      <h2>Google Fonts &amp; Custom Fonts ({fonts.length})</h2>
      <p className="rgmx-gs-sub">
        Browse {catalogLoaded ? `${allCatalog.length.toLocaleString()} Google Fonts` : 'Google Fonts catalog...'} offline with zero API key, or add self-hosted <code>.woff2</code> fonts.
      </p>

      <div className="rgmx-gs-add-row">
        <input
          value={customFamily}
          onChange={(e) => setCustomFamily(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addGoogleFont(customFamily);
            }
          }}
          placeholder="Add any Google Font name (e.g. Noto Sans JP)"
        />
        <button
          type="button"
          className="rgmx-gs-btn rgmx-gs-btn--primary"
          disabled={!customFamily.trim()}
          onClick={() => addGoogleFont(customFamily)}
        >
          + Add Google Font
        </button>
      </div>

      {googleFonts.length > 0 && (
        <div className="rgmx-gs-list" style={{ marginBottom: 18 }}>
          {googleFonts.map((font) => {
            const activeWeights = new Set(font.weights && font.weights.length > 0 ? font.weights : [font.weight || '400']);
            const meta = catalogByFamily.get(font.family.toLowerCase());
            const availableWeights = getNumericWeights(meta?.variants);
            return (
              <div key={font.id} className="rgmx-gs-item-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div>
                    <strong style={{ fontFamily: `'${font.family.replace(/'/g, "\\'")}', system-ui, sans-serif`, fontSize: 15 }}>
                      {font.family}
                    </strong>
                    <div style={{ fontSize: 11, color: 'var(--gs-muted)', fontFamily: `'${font.family.replace(/'/g, "\\'")}', system-ui, sans-serif` }}>
                      The quick brown fox jumps over the lazy dog — 123456
                    </div>
                  </div>
                  <button type="button" className="rgmx-gs-icon-del" onClick={() => removeFont(font.id)} title="Remove font">×</button>
                </div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ fontSize: 10.5, color: 'var(--gs-muted)', marginRight: 4 }}>Weights:</span>
                  {availableWeights.map((w) => (
                    <button
                      key={w}
                      type="button"
                      className={`rgmx-gs-pill-btn ${activeWeights.has(w) ? 'is-locked' : ''}`}
                      onClick={() => toggleWeight(font.id, w)}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="rgmx-gs-add-row" style={{ marginBottom: 8, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', flex: 1, minWidth: 200 }}>
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setVisibleLimit(PAGE_STEP);
            }}
            placeholder={`Search ${allCatalog.length.toLocaleString()} Google Fonts...`}
            style={{ width: '100%', paddingRight: 26 }}
          />
          {search !== '' && (
            <button type="button" onClick={() => { setSearch(''); setVisibleLimit(PAGE_STEP); }} aria-label="Clear search" title="Clear search" style={{ position: 'absolute', right: 6, background: 'transparent', border: 0, cursor: 'pointer', color: 'inherit', opacity: 0.7, padding: '0 4px', fontSize: 14, lineHeight: 1 }}>×</button>
          )}
        </div>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`rgmx-gs-pill-btn ${category === c.id ? 'is-locked' : ''}`}
              onClick={() => {
                setCategory(c.id);
                setVisibleLimit(PAGE_STEP);
              }}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ fontSize: 11, color: 'var(--gs-muted)', marginBottom: 8 }}>
        Showing {visibleCatalog.length} of {filteredCatalog.length.toLocaleString()} fonts
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 6, marginBottom: remainingCount > 0 ? 10 : 22 }}>
        {visibleCatalog.map((item) => {
          const added = installedFamilies.has(item.family.toLowerCase());
          return (
            <button
              key={item.family}
              type="button"
              className={`rgmx-gs-class-row ${added ? 'is-active' : ''}`}
              disabled={added}
              onClick={() => addGoogleFont(item.family)}
              style={{ opacity: added ? 0.65 : 1 }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.family}</span>
              <small style={{ fontSize: 9.5, opacity: 0.7 }}>{added ? 'Added' : item.category}</small>
            </button>
          );
        })}
      </div>

      {remainingCount > 0 && (
        <div style={{ marginBottom: 22 }}>
          <button
            type="button"
            className="rgmx-gs-btn"
            onClick={() => setVisibleLimit((prev) => prev + PAGE_STEP)}
          >
            Load more ({remainingCount.toLocaleString()} remaining)
          </button>
        </div>
      )}

      <h3 style={{ margin: '0 0 8px', fontSize: 13.5, color: '#f8fafc' }}>Self-Hosted Custom Fonts (.woff2, .woff, .ttf, .otf)</h3>
      <div className="rgmx-gs-add-row" style={{ flexWrap: 'wrap' }}>
        <input value={localFamily} onChange={(e) => setLocalFamily(e.target.value)} placeholder="Font family name" />
        <input value={localSrc} onChange={(e) => setLocalSrc(e.target.value)} placeholder="https://.../font.woff2" className="rgmx-gs-mono" />
        <button
          type="button"
          className="rgmx-gs-btn"
          onClick={openFontUploader}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <UploadIcon width={13} height={13} aria-hidden="true" />
          Upload
        </button>
        <button type="button" className="rgmx-gs-btn rgmx-gs-btn--primary" disabled={!localFamily.trim() || !localSrc.trim()} onClick={addLocalFont}>
          + Add Local
        </button>
      </div>
      {uploadError && (
        <p style={{ margin: '6px 0 0', fontSize: 11.5, color: '#f87171' }} role="alert">
          {uploadError}
        </p>
      )}
      {localFonts.length > 0 && (
        <div className="rgmx-gs-list">
          {localFonts.map((f) => (
            <div key={f.id} className="rgmx-gs-item-row">
              <strong>{f.family}</strong>
              <code className="rgmx-gs-mono" style={{ flex: 1, fontSize: 11, color: 'var(--gs-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {f.src}
              </code>
              <button type="button" className="rgmx-gs-icon-del" onClick={() => removeFont(f.id)} title="Remove font">×</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
