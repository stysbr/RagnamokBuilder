import { useState } from 'react';
import { RagnamoxApiClient } from '@shared/apiClient';
import type { GlobalStylesState } from '@shared/style';
import { PalettesSection } from './PalettesSection';
import { VariablesSection } from './VariablesSection';
import { ClassesSection } from './ClassesSection';
import { ThemeBreakpointsSection } from './ThemeBreakpointsSection';
import { FontsSection } from './FontsSection';
import { StyleGuidePreview } from './StyleGuidePreview';

export interface GlobalStylesBootData {
  restUrl: string;
  nonce: string;
  dashboardUrl: string;
  builderUrl: string;
  globalStyles: GlobalStylesState;
}

type StudioTab = 'palettes' | 'variables' | 'classes' | 'fonts' | 'theme';

export function GlobalStylesApp({ bootData }: { bootData: GlobalStylesBootData }) {
  const [styles, setStyles] = useState<GlobalStylesState>(bootData.globalStyles);
  const [tab, setTab] = useState<StudioTab>('palettes');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [client] = useState(() => new RagnamoxApiClient({ restUrl: bootData.restUrl, nonce: bootData.nonce }));

  const saveAll = async () => {
    setSaving(true);
    setNotice(null);
    try {
      await Promise.all([
        client.post('/styles/palettes', { palettes: styles.palettes }),
        client.post('/styles/variables', { variables: styles.variables }),
        client.post('/styles/global-classes', { classes: styles.globalClasses }),
        client.post('/styles/theme-styles', { themeStyles: styles.themeStyles }),
        client.post('/styles/breakpoints', { breakpoints: styles.breakpoints }),
        client.post('/styles/fonts', { fonts: styles.fonts ?? [] }),
      ]);
      setNotice({ kind: 'ok', text: 'All global styles saved & frontend CSS cache refreshed.' });
    } catch (err) {
      setNotice({ kind: 'err', text: err instanceof Error ? err.message : 'Failed to save global styles.' });
    } finally {
      setSaving(false);
    }
  };

  const handleRenamePropagate = async (oldName: string, newName: string) => {
    try {
      const res = await client.post<{ renamed: boolean; replacements: number }>('/styles/variables/rename', { oldName, newName });
      const fresh = await client.get<GlobalStylesState>('/styles/global');
      setStyles(fresh);
      setNotice({ kind: 'ok', text: `Renamed ${oldName} → ${newName} (${res.replacements} references updated).` });
    } catch (err) {
      setNotice({ kind: 'err', text: err instanceof Error ? err.message : 'Rename failed.' });
    }
  };

  return (
    <div className="rgmx-gs-app">
      <header className="rgmx-gs-header">
        <div className="rgmx-gs-header__left">
          <h1>Ragnamox Global Styles</h1>
          <span className="rgmx-gs-badge">Site Design System</span>
        </div>
        <div className="rgmx-gs-header__right">
          <a href={bootData.builderUrl} className="rgmx-gs-btn" style={{ textDecoration: 'none' }}>Open Visual Builder →</a>
          <button type="button" className="rgmx-gs-btn rgmx-gs-btn--primary" onClick={() => void saveAll()} disabled={saving}>
            {saving ? 'Saving...' : 'Save All Global Styles'}
          </button>
        </div>
      </header>

      {notice && (
        <div className={`rgmx-gs-notice rgmx-gs-notice--${notice.kind}`}>{notice.text}</div>
      )}

      <nav className="rgmx-gs-nav">
        <button type="button" className={tab === 'palettes' ? 'is-active' : ''} onClick={() => setTab('palettes')}>
          Color Palettes ({styles.palettes.reduce((sum, p) => sum + (Array.isArray(p.colors) ? p.colors.length : 0), 0)})
        </button>
        <button type="button" className={tab === 'variables' ? 'is-active' : ''} onClick={() => setTab('variables')}>
          CSS Variables ({styles.variables.length})
        </button>
        <button type="button" className={tab === 'classes' ? 'is-active' : ''} onClick={() => setTab('classes')}>
          Global Classes ({styles.globalClasses.length})
        </button>
        <button type="button" className={tab === 'fonts' ? 'is-active' : ''} onClick={() => setTab('fonts')}>
          Fonts ({(styles.fonts ?? []).length})
        </button>
        <button type="button" className={tab === 'theme' ? 'is-active' : ''} onClick={() => setTab('theme')}>
          Theme Styles &amp; Breakpoints
        </button>
      </nav>

      <div className="rgmx-gs-grid">
        <main className="rgmx-gs-main">
          {tab === 'palettes' && (
            <PalettesSection palettes={styles.palettes} onChange={(palettes) => setStyles((s) => ({ ...s, palettes }))} />
          )}
          {tab === 'variables' && (
            <VariablesSection
              variables={styles.variables}
              onChange={(variables) => setStyles((s) => ({ ...s, variables }))}
              onRenamePropagate={handleRenamePropagate}
            />
          )}
          {tab === 'classes' && (
            <ClassesSection classes={styles.globalClasses} onChange={(globalClasses) => setStyles((s) => ({ ...s, globalClasses }))} />
          )}
          {tab === 'fonts' && (
            <FontsSection fonts={styles.fonts ?? []} onChange={(fonts) => setStyles((s) => ({ ...s, fonts }))} />
          )}
          {tab === 'theme' && (
            <ThemeBreakpointsSection
              themeStyles={styles.themeStyles}
              breakpoints={styles.breakpoints}
              onChangeThemeStyles={(themeStyles) => setStyles((s) => ({ ...s, themeStyles }))}
              onChangeBreakpoints={(breakpoints) => setStyles((s) => ({ ...s, breakpoints }))}
            />
          )}
        </main>
        <StyleGuidePreview styles={styles} />
      </div>
    </div>
  );
}
