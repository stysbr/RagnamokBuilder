import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PlayIcon, StopIcon } from '@radix-ui/react-icons';
import { compilePreviewStylesheet } from '@shared/cssCompiler';
import { buildGoogleFontsCssUrl } from '@shared/googleFonts';
import { buildForcedStateCss, HOVER_EFFECT_PRESETS, TRANSITION_PRESETS } from '@shared/hoverPresets';
import { hasValue, patchScopedSettings, type PseudoState } from '@shared/styleTarget';
import type { ElementNode } from '@shared/element';
import { sanitizeEditorHtml, stripStyleCloseTags } from '@shared/htmlSanitizer';
import { useEditorStore } from '../store/useEditorStore';
import { renderLeafContent } from './CanvasLeafRenderer';

interface HoverStateStudioProps {
  elementId: string;
  onClose: () => void;
}

const STAGE_BASE_CSS = `
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 20px;
    min-height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    color: #0f172a;
    font-family: Inter, system-ui, -apple-system, sans-serif;
  }
  .rgmx-hs-stage-item { display: inline-flex; align-items: center; justify-content: center; max-width: 100%; }
  .rgmx-el-form { display: flex; flex-direction: column; gap: 14px; width: 100%; }
  .rgmx-field { display: flex; flex-direction: column; gap: 6px; width: 100%; }
  .rgmx-field-control { width: 100%; padding: 9px 12px; border: 1px solid rgba(148,163,184,0.38); border-radius: 8px; }
  .rgmx-form-submit { padding: 11px 20px; border: none; border-radius: 8px; background: #2563eb; color: #fff; font: inherit; font-weight: 600; }
  a { cursor: pointer; }
`;

function renderStaticSubtree(id: string, byId: Record<string, ElementNode>, visited: Set<string> = new Set()) {
  if (visited.has(id)) return null;
  const node = byId[id];
  if (!node || node.settings._hidden) return null;
  const nextVisited = new Set(visited);
  nextVisited.add(id);
  const cssId = typeof node.settings._cssId === 'string' && node.settings._cssId.trim() !== ''
    ? node.settings._cssId.trim()
    : node.id;
  const cls = [
    `rgmx-el-${node.name}`,
    typeof node.settings._cssClasses === 'string' ? node.settings._cssClasses : '',
  ].filter(Boolean).join(' ');

  return (
    <div key={node.id} id={cssId} data-rgmx-id={node.id} className={cls}>
      {node.name === 'custom-html' || node.name === 'code' ? (
        <div dangerouslySetInnerHTML={{ __html: sanitizeEditorHtml(typeof node.settings.html === 'string' ? node.settings.html : '') }} />
      ) : node.children.length > 0 ? (
        node.children.map((cid) => renderStaticSubtree(cid, byId, nextVisited))
      ) : (
        renderLeafContent(node, true)
      )}
    </div>
  );
}

function StateCardFrame({
  elementId,
  label,
  stateKey,
  isEditing,
  hasStyles,
  forcedPseudo,
  surfaceBg,
  onSelect,
}: {
  elementId: string;
  label: string;
  stateKey: PseudoState;
  isEditing: boolean;
  hasStyles: boolean;
  forcedPseudo: PseudoState;
  surfaceBg: 'light' | 'dark';
  onSelect: () => void;
}) {
  const elementsById = useEditorStore((s) => s.elementsById);
  const globalStyles = useEditorStore((s) => s.globalStyles);
  const activeBreakpoint = useEditorStore((s) => s.activeBreakpoint);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [iframeHead, setIframeHead] = useState<HTMLHeadElement | null>(null);
  const [iframeBody, setIframeBody] = useState<HTMLElement | null>(null);

  const rootNode = elementsById[elementId];
  const bp = globalStyles.breakpoints.find((b) => b.key === activeBreakpoint);
  const isBaseBp = !bp || bp.isBase;

  const googleFontsUrl = useMemo(() => buildGoogleFontsCssUrl(globalStyles.fonts ?? []), [globalStyles.fonts]);
  const compiledCss = useMemo(() => {
    const base = compilePreviewStylesheet(Object.values(elementsById), globalStyles);
    const forced = rootNode ? buildForcedStateCss(rootNode, globalStyles, forcedPseudo, activeBreakpoint, isBaseBp) : '';
    return forced ? `${base}\n\n/* Forced State Preview */\n${forced}` : base;
  }, [elementsById, globalStyles, rootNode, forcedPseudo, activeBreakpoint, isBaseBp]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const sync = () => {
      const doc = iframe.contentDocument;
      if (doc?.head && doc?.body) {
        setIframeHead(doc.head);
        setIframeBody(doc.body);
      }
    };
    if (iframe.contentDocument?.readyState === 'complete') sync();
    iframe.addEventListener('load', sync);
    return () => iframe.removeEventListener('load', sync);
  }, []);

  return (
    <div
      className={`rgmx-hs-card ${isEditing ? 'is-editing' : ''} ${stateKey !== '' ? 'is-state' : ''}`}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onSelect();
      }}
    >
      <div className="rgmx-hs-card__head">
        <span className="rgmx-hs-card__title">
          {hasStyles && <span className="rgmx-hs-dot" />}
          <strong>{label}</strong>
          {stateKey && <code>{stateKey}</code>}
        </span>
        <span className="rgmx-hs-card__badge">{isEditing ? 'Editing' : 'Click to edit'}</span>
      </div>
      <div className={`rgmx-hs-card__stage ${surfaceBg === 'dark' ? 'is-dark' : 'is-light'}`}>
        <iframe
          ref={iframeRef}
          title={`State Preview — ${label}`}
          sandbox="allow-same-origin"
          srcDoc="<!doctype html><html><head><meta charset='utf-8'></head><body></body></html>"
          className="rgmx-hs-iframe"
        />
        {iframeHead && createPortal(
          <>
            {googleFontsUrl && <link rel="stylesheet" href={googleFontsUrl} />}
            <style>{STAGE_BASE_CSS}</style>
            <style>{stripStyleCloseTags(compiledCss)}</style>
          </>,
          iframeHead,
        )}
        {iframeBody && createPortal(
          <div className="rgmx-hs-stage-item">
            {renderStaticSubtree(elementId, elementsById)}
          </div>,
          iframeBody,
        )}
      </div>
    </div>
  );
}

function bucketHasStyles(settings: Record<string, unknown>, state: PseudoState, bp: string, isBase: boolean): boolean {
  if (!state) return true;
  const bucket = isBase
    ? (settings._pseudo as Record<string, Record<string, unknown>> | undefined)?.[state]
    : ((settings._breakpoints as Record<string, Record<string, unknown>> | undefined)?.[bp]?._pseudo as Record<string, Record<string, unknown>> | undefined)?.[state];
  return Boolean(bucket && Object.values(bucket).some((v) => hasValue(v)));
}

export function HoverStateStudio({ elementId, onClose }: HoverStateStudioProps) {
  const node = useEditorStore((s) => s.elementsById[elementId]);
  const globalClasses = useEditorStore((s) => s.globalStyles.globalClasses);
  const activeClassId = useEditorStore((s) => s.activeClassId);
  const activePseudo = useEditorStore((s) => s.activePseudo);
  const activeBreakpoint = useEditorStore((s) => s.activeBreakpoint);
  const breakpoints = useEditorStore((s) => s.globalStyles.breakpoints);
  const setActivePseudo = useEditorStore((s) => s.setActivePseudo);
  const setInspectorTab = useEditorStore((s) => s.setInspectorTab);
  const updateElementSettings = useEditorStore((s) => s.updateElementSettings);
  const upsertGlobalClass = useEditorStore((s) => s.upsertGlobalClass);

  const [testing, setTesting] = useState(false);
  const [pulseHover, setPulseHover] = useState(false);
  const [showFocus, setShowFocus] = useState(false);
  const [showActive, setShowActive] = useState(false);
  const [surfaceBg, setSurfaceBg] = useState<'light' | 'dark'>('dark');

  useEffect(() => {
    setInspectorTab('style');
    if (activePseudo === '') setActivePseudo(':hover');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elementId]);

  useEffect(() => {
    if (!testing) {
      setPulseHover(false);
      return;
    }
    setPulseHover(true);
    const id = window.setInterval(() => setPulseHover((v) => !v), 1050);
    return () => window.clearInterval(id);
  }, [testing]);

  if (!node) return null;

  const activeClass = activeClassId ? globalClasses.find((c) => c.id === activeClassId) : undefined;
  const targetSettings = activeClass ? activeClass.settings : node.settings;
  const isBase = breakpoints.find((b) => b.key === activeBreakpoint)?.isBase ?? true;

  const applyHoverPreset = (presetPatch: Record<string, unknown>, recommendedTransition: string) => {
    if (activeClass) {
      const next = patchScopedSettings(activeClass.settings, presetPatch, activeBreakpoint, isBase, ':hover');
      const finalSettings = typeof next._transition === 'string' && next._transition.trim() !== ''
        ? next
        : { ...next, _transition: recommendedTransition };
      upsertGlobalClass({ ...activeClass, settings: finalSettings });
    } else {
      const next = patchScopedSettings(node.settings, presetPatch, activeBreakpoint, isBase, ':hover');
      const finalPatch: Record<string, unknown> = {
        _pseudo: next._pseudo,
        ...(!isBase ? { _breakpoints: next._breakpoints } : {}),
        ...(typeof node.settings._transition === 'string' && node.settings._transition.trim() !== ''
          ? {}
          : { _transition: recommendedTransition }),
      };
      updateElementSettings(node.id, finalPatch);
    }
    setActivePseudo(':hover');
  };

  const applyTransition = (value: string) => {
    if (activeClass) {
      upsertGlobalClass({ ...activeClass, settings: { ...activeClass.settings, _transition: value } });
    } else {
      updateElementSettings(node.id, { _transition: value });
    }
  };

  const currentTransition = typeof targetSettings._transition === 'string' ? targetSettings._transition : '';

  const cards: Array<{ key: PseudoState; label: string; forced: PseudoState }> = [
    { key: '', label: 'Default', forced: testing && pulseHover ? ':hover' : '' },
    { key: ':hover', label: 'Hover', forced: ':hover' },
    ...(showFocus || bucketHasStyles(targetSettings, ':focus', activeBreakpoint, isBase)
      ? [{ key: ':focus' as PseudoState, label: 'Focus', forced: ':focus' as PseudoState }]
      : []),
    ...(showActive || bucketHasStyles(targetSettings, ':active', activeBreakpoint, isBase)
      ? [{ key: ':active' as PseudoState, label: 'Pressed', forced: ':active' as PseudoState }]
      : []),
  ];

  return (
    <section className="rgmx-hs-studio" aria-label="Hover and State Studio">
      <header className="rgmx-hs-bar">
        <div className="rgmx-hs-bar__left">
          <button type="button" className="rgmx-ed-btn" onClick={onClose}>
            ← Back to Page
          </button>
          <span className="rgmx-hs-ident">
            <strong>{node.label || node.name}</strong>
            <code>{activeClass ? `.${activeClass.name}` : `#${node.id}`}</code>
          </span>
        </div>

        <div className="rgmx-hs-bar__right">
          <button
            type="button"
            className={`rgmx-ed-btn ${surfaceBg === 'dark' ? 'rgmx-ed-btn--active' : ''}`}
            onClick={() => setSurfaceBg((b) => (b === 'dark' ? 'light' : 'dark'))}
            title="Toggle stage background contrast"
          >
            {surfaceBg === 'dark' ? 'Dark BG' : 'Light BG'}
          </button>
          <button
            type="button"
            className={`rgmx-ed-btn ${showFocus ? 'rgmx-ed-btn--active' : ''}`}
            onClick={() => setShowFocus((v) => !v)}
          >
            + Focus
          </button>
          <button
            type="button"
            className={`rgmx-ed-btn ${showActive ? 'rgmx-ed-btn--active' : ''}`}
            onClick={() => setShowActive((v) => !v)}
          >
            + Pressed
          </button>
          <button
            type="button"
            className={`rgmx-ed-btn ${testing ? 'rgmx-ed-btn--primary' : ''}`}
            onClick={() => setTesting((v) => !v)}
            title="Animate Default card between Default and Hover"
          >
            {testing ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><StopIcon width={11} height={11} aria-hidden /> Stop Test</span> : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><PlayIcon width={11} height={11} aria-hidden /> Test Transition</span>}
          </button>
        </div>
      </header>

      <div className="rgmx-hs-canvas">
        <div className={`rgmx-hs-grid rgmx-hs-grid--${Math.min(cards.length, 4)}`}>
          {cards.map((card) => (
            <StateCardFrame
              key={card.key || 'default'}
              elementId={elementId}
              label={card.key === '' && testing ? (pulseHover ? 'Default → Hover' : 'Default') : card.label}
              stateKey={card.key}
              isEditing={activePseudo === card.key}
              hasStyles={bucketHasStyles(targetSettings, card.key, activeBreakpoint, isBase)}
              forcedPseudo={card.forced}
              surfaceBg={surfaceBg}
              onSelect={() => {
                setActivePseudo(card.key);
                setInspectorTab('style');
              }}
            />
          ))}
        </div>
      </div>

      <footer className="rgmx-hs-dock">
        <div className="rgmx-hs-dock__group">
          <span className="rgmx-hs-dock__label">Hover Presets</span>
          <div className="rgmx-hs-presets">
            {HOVER_EFFECT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="rgmx-hs-preset"
                onClick={() => applyHoverPreset(preset.patch, preset.recommendedTransition)}
                title={preset.hint}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rgmx-hs-dock__group">
          <span className="rgmx-hs-dock__label">Transition</span>
          <div className="rgmx-hs-presets">
            {TRANSITION_PRESETS.map((tp) => {
              const active = currentTransition === tp.value;
              return (
                <button
                  key={tp.id}
                  type="button"
                  className={`rgmx-hs-preset ${active ? 'is-active' : ''}`}
                  onClick={() => applyTransition(tp.value)}
                >
                  {tp.label}
                </button>
              );
            })}
            <button
              type="button"
              className="rgmx-hs-preset"
              onClick={() => applyTransition('')}
              title="Clear transition"
            >
              Reset
            </button>
          </div>
        </div>
      </footer>
    </section>
  );
}
