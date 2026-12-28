import { useEffect, useMemo, useState } from 'react';
import { TextAlignCenterIcon, TextAlignJustifyIcon, TextAlignLeftIcon, TextAlignRightIcon } from '@radix-ui/react-icons';
import type { ActiveScopeKind } from '@shared/styleTarget';
import { hasValue } from '@shared/styleTarget';
import { AVAILABLE_WEIGHTS, defaultWeightsFor, genericFallbackForCategory, getCachedGoogleFonts, loadAllGoogleFonts, POPULAR_GOOGLE_FONTS, type GoogleFontMeta } from '@shared/googleFonts';
import { AccordionGroup } from './AccordionGroup';
import { PropertyField } from './PropertyField';
import { ColorTokenInput } from './ColorTokenInput';
import { IconButtonGroup } from './IconButtonGroup';
import { UnitValueInput } from './UnitValueInput';
import { useEditorStore } from '../store/useEditorStore';

interface StyleGroupProps {
  read: (key: string) => unknown;
  scope: ActiveScopeKind;
  forceOpen?: boolean;
  onPatch: (patch: Record<string, unknown>) => void;
  onReset: (keys: string[]) => void;
}

const TYPO_KEYS = ['_fontFamily', '_fontSize', '_fontWeight', '_lineHeight', '_letterSpacing', '_color', '_textAlign', '_textTransform', '_textDecoration'];
const str = (v: unknown) => (typeof v === 'string' ? v : '');

export function TypographyControlGroup({ read, scope, forceOpen = false, onPatch, onReset }: StyleGroupProps) {
  const globalStyles = useEditorStore((s) => s.globalStyles);
  const setGlobalStyles = useEditorStore((s) => s.setGlobalStyles);
  const fonts = globalStyles.fonts ?? [];
  const variables = globalStyles.variables;
  const [customFontMode, setCustomFontMode] = useState(false);
  const [browseGoogleMode, setBrowseGoogleMode] = useState(false);
  const [googleSearch, setGoogleSearch] = useState('');
  const [allCatalog, setAllCatalog] = useState<GoogleFontMeta[]>(() => getCachedGoogleFonts() ?? POPULAR_GOOGLE_FONTS);
  const hasAny = TYPO_KEYS.some((k) => hasValue(read(k)));

  const { filteredGoogleCatalog, totalGoogleMatches } = useMemo(() => {
    if (!browseGoogleMode) return { filteredGoogleCatalog: [] as GoogleFontMeta[], totalGoogleMatches: 0 };
    const q = googleSearch.trim().toLowerCase();
    const list = q
      ? allCatalog.filter((f) => f.family.toLowerCase().includes(q) || f.category.includes(q))
      : allCatalog;
    return { filteredGoogleCatalog: list.slice(0, 40), totalGoogleMatches: list.length };
  }, [allCatalog, browseGoogleMode, googleSearch]);

  useEffect(() => {
    if (!browseGoogleMode) return;
    let active = true;
    void loadAllGoogleFonts().then((list) => {
      if (active) setAllCatalog(list);
    });
    return () => { active = false; };
  }, [browseGoogleMode]);

  const applyCatalogFont = (familyName: string) => {
    const clean = familyName.trim();
    if (!clean) return;
    const match = allCatalog.find((f) => f.family.toLowerCase() === clean.toLowerCase());
    if (!match) return;
    const exists = fonts.some((f) => f.family.toLowerCase() === match.family.toLowerCase());
    if (!exists) {
      const defaults = defaultWeightsFor(match.variants);
      setGlobalStyles({
        ...globalStyles,
        fonts: [
          ...fonts,
          {
            id: `gf_${match.family.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
            family: match.family,
            weight: defaults[0] ?? '400',
            weights: defaults,
            style: 'normal',
            src: '',
            format: 'google',
            source: 'google',
          },
        ],
      });
    }
    const fallback = genericFallbackForCategory(match.category);
    onPatch({ _fontFamily: `'${match.family}', ${fallback}` });
    setGoogleSearch('');
    setBrowseGoogleMode(false);
  };

  const googleFonts = fonts.filter((f) => f.source === 'google');
  const localFonts = fonts.filter((f) => f.source !== 'google');
  const typoVars = variables.filter((v) => v.category === 'typography' || v.name.includes('font'));
  const currentFont = str(read('_fontFamily'));

  const catalogFallbackFor = (family: string): string => {
    const match = allCatalog.find((f) => f.family.toLowerCase() === family.toLowerCase());
    return genericFallbackForCategory(match?.category);
  };

  const knownValues = new Set<string>([
    '',
    ...fonts.map((f) => `'${f.family}', ${catalogFallbackFor(f.family)}`),
    ...fonts.map((f) => `'${f.family}', sans-serif`),
    ...typoVars.map((v) => `var(${v.name})`),
    'Inter, system-ui, sans-serif',
    'Georgia, serif',
    'ui-monospace, SFMono-Regular, monospace',
  ]);
  const isCustomVal = currentFont !== '' && !knownValues.has(currentFont);
  const showCustomInput = customFontMode || isCustomVal;

  return (
    <AccordionGroup title="Typography" forceOpen={forceOpen} hasActive={hasAny} scope={scope} onResetGroup={() => onReset(TYPO_KEYS)}>
      <PropertyField label="Color" modified={hasValue(read('_color'))} scope={scope} onReset={() => onReset(['_color'])}>
        <ColorTokenInput value={str(read('_color'))} placeholder="var(--rgmx-text)" onChange={(v) => onPatch({ _color: v })} />
      </PropertyField>
      <PropertyField label="Font Family" modified={hasValue(read('_fontFamily'))} scope={scope} onReset={() => { setCustomFontMode(false); setBrowseGoogleMode(false); onReset(['_fontFamily']); }}>
        <select
          value={browseGoogleMode ? '__browse_google__' : showCustomInput ? '__custom__' : currentFont}
          onChange={(e) => {
            const val = e.target.value;
            if (val === '__browse_google__') {
              setCustomFontMode(false);
              setBrowseGoogleMode(true);
              return;
            }
            if (val === '__custom__') {
              setBrowseGoogleMode(false);
              setCustomFontMode(true);
              return;
            }
            setBrowseGoogleMode(false);
            setCustomFontMode(false);
            onPatch({ _fontFamily: val });
          }}
        >
          <option value="">Default (Inherit)</option>
          {googleFonts.length > 0 && (
            <optgroup label="Google Fonts (Active)">
              {googleFonts.map((f) => {
                const preferred = `'${f.family}', ${catalogFallbackFor(f.family)}`;
                const legacy = `'${f.family}', sans-serif`;
                const val = currentFont === legacy ? legacy : preferred;
                return <option key={f.id} value={val}>{f.family}</option>;
              })}
            </optgroup>
          )}
          <option value="__browse_google__">Browse all Google Fonts ({allCatalog.length > 40 ? allCatalog.length.toLocaleString() : '1,961'})...</option>
          {localFonts.length > 0 && (
            <optgroup label="Custom Fonts">
              {localFonts.map((f) => (
                <option key={f.id} value={`'${f.family}', sans-serif`}>{f.family}</option>
              ))}
            </optgroup>
          )}
          {typoVars.length > 0 && (
            <optgroup label="CSS Variables">
              {typoVars.map((v) => (
                <option key={v.name} value={`var(${v.name})`}>{v.name}</option>
              ))}
            </optgroup>
          )}
          <optgroup label="System">
            <option value="Inter, system-ui, sans-serif">System Sans</option>
            <option value="Georgia, serif">System Serif</option>
            <option value="ui-monospace, SFMono-Regular, monospace">Monospace</option>
          </optgroup>
          <option value="__custom__">Custom font stack...</option>
        </select>
        {browseGoogleMode && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
            <div style={{ display: 'flex', gap: 4 }}>
              <input
                value={googleSearch}
                autoFocus
                placeholder={`Search ${allCatalog.length.toLocaleString()} Google Fonts...`}
                onChange={(e) => setGoogleSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setBrowseGoogleMode(false);
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    const exact = allCatalog.find((f) => f.family.toLowerCase() === googleSearch.trim().toLowerCase());
                    const pick = exact ?? filteredGoogleCatalog[0];
                    if (pick) applyCatalogFont(pick.family);
                  }
                }}
                style={{ flex: 1 }}
              />
              <button type="button" className="rgmx-ed-btn" onClick={() => setBrowseGoogleMode(false)} title="Cancel">×</button>
            </div>
            <div
              style={{
                maxHeight: 160,
                overflowY: 'auto',
                border: '1px solid var(--rgmx-ui-border-strong)',
                borderRadius: 6,
                background: 'var(--rgmx-ui-panel)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {filteredGoogleCatalog.length === 0 ? (
                <span style={{ fontSize: 11, color: 'var(--rgmx-ui-muted)', padding: '6px 8px' }}>No matching fonts.</span>
              ) : (
                <>
                  {filteredGoogleCatalog.map((f) => (
                    <button
                      key={f.family}
                      type="button"
                      className="rgmx-ed-btn"
                      style={{ justifyContent: 'space-between', height: 26, padding: '0 8px', border: 'none', borderRadius: 0, background: 'transparent' }}
                      onClick={() => applyCatalogFont(f.family)}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.family}</span>
                      <small style={{ fontSize: 9.5, color: 'var(--rgmx-ui-muted)' }}>{f.category}</small>
                    </button>
                  ))}
                  {totalGoogleMatches > filteredGoogleCatalog.length && (
                    <span style={{ fontSize: 10, color: 'var(--rgmx-ui-muted)', padding: '4px 8px', borderTop: '1px solid var(--rgmx-ui-border)' }}>
                      Showing {filteredGoogleCatalog.length} of {totalGoogleMatches.toLocaleString()} — refine search
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        )}
        {showCustomInput && !browseGoogleMode && (
          <input
            value={currentFont}
            placeholder="'Plus Jakarta Sans', sans-serif"
            onChange={(e) => onPatch({ _fontFamily: e.target.value })}
            style={{ marginTop: 4 }}
          />
        )}
      </PropertyField>
      <PropertyField label="Font Size" modified={hasValue(read('_fontSize'))} scope={scope} onReset={() => onReset(['_fontSize'])}>
        <UnitValueInput varFilter="fontSize" value={str(read('_fontSize'))} placeholder="1rem / clamp(...)" defaultUnit="rem" onChange={(v) => onPatch({ _fontSize: v })} />
      </PropertyField>
      <div className="rgmx-ed-row">
        <PropertyField label="Weight" modified={hasValue(read('_fontWeight'))} scope={scope} onReset={() => onReset(['_fontWeight'])}>
          <select value={str(read('_fontWeight'))} onChange={(e) => onPatch({ _fontWeight: e.target.value })}>
            <option value="">Default</option>
            {AVAILABLE_WEIGHTS.map((w) => <option key={w} value={w}>{w}</option>)}
          </select>
        </PropertyField>
        <PropertyField label="Line Height" modified={hasValue(read('_lineHeight'))} scope={scope} onReset={() => onReset(['_lineHeight'])}>
          <UnitValueInput varFilter="lineHeight" value={str(read('_lineHeight'))} placeholder="1.5" allowUnitless defaultUnit="" onChange={(v) => onPatch({ _lineHeight: v })} />
        </PropertyField>
      </div>
      <PropertyField label="Letter Spacing" modified={hasValue(read('_letterSpacing'))} scope={scope} onReset={() => onReset(['_letterSpacing'])}>
        <UnitValueInput varFilter="letterSpacing" value={str(read('_letterSpacing'))} placeholder="-0.02em" defaultUnit="em" onChange={(v) => onPatch({ _letterSpacing: v })} />
      </PropertyField>
      <PropertyField label="Text Align" modified={hasValue(read('_textAlign'))} scope={scope} onReset={() => onReset(['_textAlign'])}>
        <IconButtonGroup
          value={str(read('_textAlign'))}
          onChange={(v) => onPatch({ _textAlign: v })}
          options={[
            {
              value: 'left',
              title: 'Align Left',
              icon: <TextAlignLeftIcon width={14} height={14} aria-hidden />,
            },
            {
              value: 'center',
              title: 'Align Center',
              icon: <TextAlignCenterIcon width={14} height={14} aria-hidden />,
            },
            {
              value: 'right',
              title: 'Align Right',
              icon: <TextAlignRightIcon width={14} height={14} aria-hidden />,
            },
            {
              value: 'justify',
              title: 'Justify',
              icon: <TextAlignJustifyIcon width={14} height={14} aria-hidden />,
            },
          ]}
        />
      </PropertyField>
      <div className="rgmx-ed-row">
        <PropertyField label="Transform" modified={hasValue(read('_textTransform'))} scope={scope} onReset={() => onReset(['_textTransform'])}>
          <select value={str(read('_textTransform'))} onChange={(e) => onPatch({ _textTransform: e.target.value })}>
            <option value="">Default</option>
            <option value="uppercase">uppercase</option>
            <option value="capitalize">capitalize</option>
            <option value="lowercase">lowercase</option>
          </select>
        </PropertyField>
        <PropertyField label="Decoration" modified={hasValue(read('_textDecoration'))} scope={scope} onReset={() => onReset(['_textDecoration'])}>
          <select value={str(read('_textDecoration'))} onChange={(e) => onPatch({ _textDecoration: e.target.value })}>
            <option value="">Default</option>
            <option value="none">none</option>
            <option value="underline">underline</option>
            <option value="line-through">line-through</option>
          </select>
        </PropertyField>
      </div>
    </AccordionGroup>
  );
}
