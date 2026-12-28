import { useState } from 'react';
import type { RagnamoxApiClient } from '@shared/apiClient';
import type { GlobalStylesState } from '@shared/style';
import { useEditorStore } from '../store/useEditorStore';
import { PalettesSection } from '../../GlobalStyles/PalettesSection';
import { VariablesSection } from '../../GlobalStyles/VariablesSection';
import { ClassesSection } from '../../GlobalStyles/ClassesSection';
import { ThemeBreakpointsSection } from '../../GlobalStyles/ThemeBreakpointsSection';
import { FontsSection } from '../../GlobalStyles/FontsSection';
import { StyleGuidePreview } from '../../GlobalStyles/StyleGuidePreview';
import { LiveCanvas } from './LiveCanvas';
import '../../GlobalStyles/global-styles.css';

type StudioTab = 'palettes' | 'variables' | 'classes' | 'fonts' | 'theme';
type PreviewTab = 'guide' | 'page';

interface GlobalStylesWorkspaceProps {
  client: RagnamoxApiClient;
  onClose: () => void;
  onReloadContent?: () => void;
  onSaveAsComponent?: (elementId: string) => void;
}

const NAV_ITEMS: Array<{ id: StudioTab; label: string; desc: string }> = [
  { id: 'palettes', label: 'Color Palettes', desc: 'Brand & semantic swatches' },
  { id: 'variables', label: 'CSS Variables', desc: 'Design tokens in :root' },
  { id: 'classes', label: 'Global Classes', desc: 'Reusable utility & UI classes' },
  { id: 'fonts', label: 'Fonts (Google)', desc: 'Google Fonts & local .woff2' },
  { id: 'theme', label: 'Typography & Theme', desc: 'Base styles & breakpoints' },
];

export function GlobalStylesWorkspace({ client, onClose, onReloadContent, onSaveAsComponent }: GlobalStylesWorkspaceProps) {
  const styles = useEditorStore((s) => s.globalStyles);
  const setGlobalStyles = useEditorStore((s) => s.setGlobalStyles);
  const [tab, setTab] = useState<StudioTab>('palettes');
  const [previewTab, setPreviewTab] = useState<PreviewTab>('guide');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [unusedClasses, setUnusedClasses] = useState<string[]>([]);
  const [unusedVariables, setUnusedVariables] = useState<string[]>([]);

  const handleAudit = async () => {
    try {
      const res = await client.get<{ unusedClasses: string[]; unusedVariables: string[]; pagesScanned: number }>('/styles/audit');
      setUnusedClasses(res.unusedClasses ?? []);
      setUnusedVariables(res.unusedVariables ?? []);
      setTab('classes');
      setNotice({
        kind: 'ok',
        text: `Scanned ${res.pagesScanned} pages: ${res.unusedClasses.length} unused class(es), ${res.unusedVariables.length} unused var(s).`,
      });
    } catch {
      setNotice({ kind: 'err', text: 'Style audit failed.' });
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(styles, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ragnamox-design-system.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text()) as GlobalStylesState;
        if (!parsed || typeof parsed !== 'object') throw new Error('Invalid file');
        setGlobalStyles({
          breakpoints: Array.isArray(parsed.breakpoints) ? parsed.breakpoints : styles.breakpoints,
          variables: Array.isArray(parsed.variables) ? parsed.variables : styles.variables,
          palettes: Array.isArray(parsed.palettes) ? parsed.palettes : styles.palettes,
          globalClasses: Array.isArray(parsed.globalClasses) ? parsed.globalClasses : styles.globalClasses,
          themeStyles: parsed.themeStyles && typeof parsed.themeStyles === 'object' ? parsed.themeStyles : styles.themeStyles,
          fonts: Array.isArray(parsed.fonts) ? parsed.fonts : styles.fonts,
        });
        setNotice({ kind: 'ok', text: 'Design system imported. Click Save Global Styles to persist.' });
      } catch {
        setNotice({ kind: 'err', text: 'Invalid design system JSON file.' });
      }
    };
    input.click();
  };

  const countFor = (id: StudioTab): number => {
    if (id === 'palettes') return styles.palettes.reduce((sum, p) => sum + (Array.isArray(p.colors) ? p.colors.length : 0), 0);
    if (id === 'variables') return styles.variables.length;
    if (id === 'classes') return styles.globalClasses.length;
    if (id === 'fonts') return (styles.fonts ?? []).length;
    return styles.breakpoints.length;
  };

  const saveAll = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const current = useEditorStore.getState().globalStyles;
      await Promise.all([
        client.post('/styles/palettes', { palettes: current.palettes }),
        client.post('/styles/variables', { variables: current.variables }),
        client.post('/styles/global-classes', { classes: current.globalClasses }),
        client.post('/styles/theme-styles', { themeStyles: current.themeStyles }),
        client.post('/styles/breakpoints', { breakpoints: current.breakpoints }),
        client.post('/styles/fonts', { fonts: current.fonts ?? [] }),
      ]);
      setNotice({ kind: 'ok', text: 'Global styles saved & synced across site.' });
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
      setGlobalStyles(fresh);
      onReloadContent?.();
      setNotice({ kind: 'ok', text: `Renamed ${oldName} → ${newName} (${res.replacements} references updated).` });
    } catch (err) {
      setNotice({ kind: 'err', text: err instanceof Error ? err.message : 'Rename failed.' });
    }
  };

  return (
    <div className="rgmx-gsw">
      <aside className="rgmx-gsw__nav">
        <div className="rgmx-gsw__nav-head">
          <button type="button" className="rgmx-gsw__back" onClick={onClose}>
            ← Back to Page Editor
          </button>
          <div className="rgmx-gsw__nav-title">Site Design System</div>
        </div>

        <div className="rgmx-gsw__nav-list">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`rgmx-gsw__nav-item ${tab === item.id ? 'is-active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <div className="rgmx-gsw__nav-row">
                <span>{item.label}</span>
                <span className="rgmx-gsw__count">{countFor(item.id)}</span>
              </div>
              <small>{item.desc}</small>
            </button>
          ))}
        </div>

        <div className="rgmx-gsw__nav-foot">
          <div style={{ display: 'flex', gap: 5 }}>
            <button type="button" className="rgmx-gs-btn" style={{ flex: 1, height: 30, fontSize: 11 }} onClick={() => void handleAudit()}>
              Audit
            </button>
            <button type="button" className="rgmx-gs-btn" style={{ flex: 1, height: 30, fontSize: 11 }} onClick={handleExportJson}>
              Export
            </button>
            <button type="button" className="rgmx-gs-btn" style={{ flex: 1, height: 30, fontSize: 11 }} onClick={handleImportJson}>
              Import
            </button>
          </div>
          <button type="button" className="rgmx-gs-btn rgmx-gs-btn--primary rgmx-gsw__save" onClick={() => void saveAll()} disabled={saving}>
            {saving ? 'Saving...' : 'Save Global Styles'}
          </button>
          {notice && <div className={`rgmx-gsw__msg rgmx-gsw__msg--${notice.kind}`}>{notice.text}</div>}
        </div>
      </aside>

      <section className="rgmx-gsw__editor">
        <div className="rgmx-gsw__editor-inner">
          {tab === 'palettes' && (
            <PalettesSection palettes={styles.palettes} onChange={(palettes) => setGlobalStyles({ ...styles, palettes })} />
          )}
          {tab === 'variables' && (
            <VariablesSection
              variables={styles.variables}
              unusedNames={unusedVariables}
              onChange={(variables) => setGlobalStyles({ ...styles, variables })}
              onRenamePropagate={handleRenamePropagate}
            />
          )}
          {tab === 'classes' && (
            <ClassesSection
              classes={styles.globalClasses}
              unusedNames={unusedClasses}
              onCleanedUnused={() => setUnusedClasses([])}
              onChange={(globalClasses) => setGlobalStyles({ ...styles, globalClasses })}
            />
          )}
          {tab === 'fonts' && (
            <FontsSection
              fonts={styles.fonts ?? []}
              onChange={(fonts) => setGlobalStyles({ ...styles, fonts })}
            />
          )}
          {tab === 'theme' && (
            <ThemeBreakpointsSection
              themeStyles={styles.themeStyles}
              breakpoints={styles.breakpoints}
              onChangeThemeStyles={(themeStyles) => setGlobalStyles({ ...styles, themeStyles })}
              onChangeBreakpoints={(breakpoints) => setGlobalStyles({ ...styles, breakpoints })}
            />
          )}
        </div>
      </section>

      <section className="rgmx-gsw__preview">
        <div className="rgmx-gsw__preview-bar">
          <span className="rgmx-gsw__preview-label">Preview</span>
          <div className="rgmx-gsw__seg">
            <button type="button" className={previewTab === 'guide' ? 'is-active' : ''} onClick={() => setPreviewTab('guide')}>
              Style Guide
            </button>
            <button type="button" className={previewTab === 'page' ? 'is-active' : ''} onClick={() => setPreviewTab('page')}>
              Live Page
            </button>
          </div>
        </div>
        <div className="rgmx-gsw__preview-body">
          {previewTab === 'guide' ? (
            <StyleGuidePreview styles={styles} />
          ) : (
            <LiveCanvas onSaveAsComponent={onSaveAsComponent} />
          )}
        </div>
      </section>
    </div>
  );
}
