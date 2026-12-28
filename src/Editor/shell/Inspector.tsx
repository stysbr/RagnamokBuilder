import { useState } from 'react';
import { EnterFullScreenIcon, TrashIcon } from '@radix-ui/react-icons';
import { buildAiElementContext, type ElementSchema } from '@shared/element';
import { readInheritedValue, readScopedValue, type ActiveScopeKind } from '@shared/styleTarget';
import { useEditorStore } from '../store/useEditorStore';
import { ClassStateBar } from './ClassStateBar';
import { AgentPromptBox } from './AgentPromptBox';
import { SearchInput } from '../controls/SearchInput';
import { LayoutControlGroup } from '../controls/LayoutControlGroup';
import { TypographyControlGroup } from '../controls/TypographyControlGroup';
import { BackgroundControlGroup } from '../controls/BackgroundControlGroup';
import { BorderShadowControlGroup, TransformFilterControlGroup } from '../controls/BorderShadowControlGroup';
import { CustomAttributesControl } from '../controls/CustomAttributesControl';
import { SchemaContentControls } from '../controls/SchemaContentControls';
import { AccordionGroup } from '../controls/AccordionGroup';
import { MotionControlGroup } from '../controls/MotionControlGroup';
import { ConditionsControl } from '../controls/ConditionsControl';
import { InteractionsControl } from '../controls/InteractionsControl';
import { ComponentInstanceControls } from '../controls/ComponentInstanceControls';
import { FormQuickFields } from '../controls/FormQuickFields';
import { CssVarDatalist } from '../controls/CssVarDatalist';
import type { RagnamoxApiClient } from '@shared/apiClient';
import { ElementIcon } from './ElementIcon';
import {
  IconCheck,
  IconComponent,
  IconContent,
  IconCopy,
  IconMotion,
  IconPaste,
  IconSliders,
  IconSparkle,
} from './EditorIcons';

interface InspectorProps {
  client?: RagnamoxApiClient;
  schemas?: ElementSchema[];
  aiConfigured?: boolean;
  aiModel?: string;
  adminUrl?: string;
  onSyncFromServer: () => Promise<void> | void;
  onNotify?: (kind: 'ok' | 'error', text: string) => void;
}

export function Inspector({
  client,
  schemas = [],
  aiConfigured = false,
  aiModel,
  adminUrl,
  onSyncFromServer,
  onNotify,
}: InspectorProps) {
  const pageId = useEditorStore((s) => s.pageId);
  const selectedId = useEditorStore((s) => s.selectedId);
  const node = useEditorStore((s) => (s.selectedId ? s.elementsById[s.selectedId] : undefined));
  const parentNode = useEditorStore((s) => {
    const cur = s.selectedId ? s.elementsById[s.selectedId] : undefined;
    return cur && cur.parent && cur.parent !== '0' ? s.elementsById[cur.parent] : undefined;
  });
  const globalClasses = useEditorStore((s) => s.globalStyles.globalClasses);
  const breakpoints = useEditorStore((s) => s.globalStyles.breakpoints);
  const activeBreakpoint = useEditorStore((s) => s.activeBreakpoint);
  const activeClassId = useEditorStore((s) => s.activeClassId);
  const activePseudo = useEditorStore((s) => s.activePseudo);
  const inspectorTab = useEditorStore((s) => s.inspectorTab);
  const showGridOverlay = useEditorStore((s) => s.showGridOverlay);
  const setInspectorTab = useEditorStore((s) => s.setInspectorTab);
  const setShowGridOverlay = useEditorStore((s) => s.setShowGridOverlay);
  const updateElementSettings = useEditorStore((s) => s.updateElementSettings);
  const updateElementLabel = useEditorStore((s) => s.updateElementLabel);
  const patchActiveStyle = useEditorStore((s) => s.patchActiveStyle);
  const resetActiveStyleKeys = useEditorStore((s) => s.resetActiveStyleKeys);
  const copyElementStyles = useEditorStore((s) => s.copyElementStyles);
  const removeElement = useEditorStore((s) => s.removeElement);
  const focusOverlayId = useEditorStore((s) => s.focusOverlayId);
  const setFocusOverlayId = useEditorStore((s) => s.setFocusOverlayId);
  const pasteElementStyles = useEditorStore((s) => s.pasteElementStyles);
  const hasClipboard = useEditorStore((s) => s.styleClipboard !== null);
  const editingComponentId = useEditorStore((s) => s.editingComponentId);
  const convertElementToComponent = useEditorStore((s) => s.convertElementToComponent);
  const [copied, setCopied] = useState<'id' | 'ctx' | null>(null);
  const [styleSearch, setStyleSearch] = useState('');

  const matchGroup = (keywords: string): boolean => {
    const q = styleSearch.trim().toLowerCase();
    return q === '' || keywords.toLowerCase().includes(q);
  };

  if (!selectedId || !node) {
    return (
      <aside className="rgmx-ed-inspector">
        <p className="rgmx-ed-muted">Select an element to inspect its ID, classes, styles, motion, and AI prompt.</p>
      </aside>
    );
  }

  const bp = breakpoints.find((b) => b.key === activeBreakpoint);
  const isBaseBp = !bp || bp.isBase;
  const activeClass = activeClassId ? globalClasses.find((c) => c.id === activeClassId) : undefined;
  const targetSettings = activeClass ? activeClass.settings : node.settings;
  const scope: ActiveScopeKind = activePseudo !== '' || !isBaseBp ? 'state' : activeClass ? 'class' : 'id';

  const appliedClassNames = typeof node.settings._cssClasses === 'string'
    ? node.settings._cssClasses.split(/\s+/).filter(Boolean)
    : [];
  const appliedClassSettings = globalClasses
    .filter((c) => appliedClassNames.includes(c.name) || (node.settings._cssGlobalClasses ?? []).includes(c.id))
    .map((c) => c.settings);

  const read = (key: string) => readScopedValue(targetSettings, key, activeBreakpoint, isBaseBp, activePseudo);
  const readEffective = (key: string) =>
    readInheritedValue(
      targetSettings,
      key,
      activeBreakpoint,
      isBaseBp,
      activePseudo,
      activeClass ? [] : appliedClassSettings,
    );

  const parentClassNames = typeof parentNode?.settings._cssClasses === 'string'
    ? parentNode.settings._cssClasses.split(/\s+/).filter(Boolean)
    : [];
  const parentClassSettings = parentNode
    ? globalClasses
        .filter((c) => parentClassNames.includes(c.name) || (parentNode.settings._cssGlobalClasses ?? []).includes(c.id))
        .map((c) => c.settings)
    : [];
  const parentDisplay = parentNode
    ? readInheritedValue(parentNode.settings, '_display', activeBreakpoint, isBaseBp, '', parentClassSettings)
    : undefined;
  const parentIsGrid = parentDisplay === 'grid';

  const activeSchema = schemas.find((s) => s.name === node.name);

  const copyText = async (value: string, kind: 'id' | 'ctx') => {
    await navigator.clipboard?.writeText(value);
    setCopied(kind);
    window.setTimeout(() => setCopied(null), 1500);
  };

  return (
    <aside className="rgmx-ed-inspector">
      <CssVarDatalist />
      <div className="rgmx-ed-insp-header">
        <div className="rgmx-ed-insp-ident" title={`${node.label || node.name} (#${node.id})`}>
          <span className="rgmx-ed-insp-elicon"><ElementIcon name={node.name} size={14} /></span>
          <div className="rgmx-ed-insp-names">
            <strong>{node.label || node.name}</strong>
            <button type="button" className="rgmx-ed-id-inline" onClick={() => copyText(`#${node.id}`, 'id')} title="Copy unique ID">
              {copied === 'id' ? <IconCheck size={10} /> : null}
              <span>#{node.id}</span>
            </button>
          </div>
        </div>
        <div className="rgmx-ed-insp-tools">
          <button type="button" className="rgmx-ed-icon-tool" onClick={() => copyElementStyles(node.id)} title="Copy element styles" aria-label="Copy Style">
            <IconCopy size={13} />
          </button>
          {!editingComponentId && node.name !== 'component' && (
            <button
              type="button"
              className="rgmx-ed-icon-tool is-accent-hover"
              title="Save element as reusable Component"
              aria-label="Save as Component"
              onClick={async () => {
                const name = window.prompt('Component name:', node.label || node.name);
                if (!name?.trim()) return;
                const created = convertElementToComponent(node.id, name);
                if (created && client) {
                  try {
                    await client.post('/components', { component: created });
                    onNotify?.('ok', `Saved as component "${created.name}".`);
                  } catch {
                    onNotify?.('error', 'Created locally, but server save failed.');
                  }
                }
              }}
            >
              <IconComponent size={13} />
            </button>
          )}
          {hasClipboard && (
            <button type="button" className="rgmx-ed-icon-tool" onClick={() => pasteElementStyles(node.id)} title="Paste styles" aria-label="Paste Style">
              <IconPaste size={13} />
            </button>
          )}
          {['offcanvas', 'dropdown', 'toggle'].includes(node.name) && (
            <button
              type="button"
              className={`rgmx-ed-icon-tool ${focusOverlayId === node.id ? 'is-accent' : ''}`}
              onClick={() => setFocusOverlayId(focusOverlayId === node.id ? null : node.id)}
              title={focusOverlayId === node.id ? 'Exit Focus View (Esc)' : 'Edit in Focus View'}
              aria-label="Focus View"
            >
              <EnterFullScreenIcon width={13} height={13} aria-hidden />
            </button>
          )}
          <button
            type="button"
            className="rgmx-ed-icon-tool is-accent-hover"
            onClick={() => copyText(buildAiElementContext(pageId, node), 'ctx')}
            title="Copy AI context for this element"
            aria-label="Copy AI Context"
          >
            {copied === 'ctx' ? <IconCheck size={13} /> : <IconSparkle size={13} />}
          </button>
          <button
            type="button"
            className="rgmx-ed-icon-tool rgmx-ed-icon-tool--danger"
            onClick={() => removeElement(node.id)}
            title={`Delete ${node.label || node.name}`}
            aria-label={`Delete ${node.label || node.name}`}
          >
            <TrashIcon width={13} height={13} aria-hidden />
          </button>
        </div>
      </div>

      <ClassStateBar elementId={node.id} />

      <div className="rgmx-ed-insp-tabs" role="tablist" aria-label="Inspector sections">
        {([
          { id: 'content', label: 'Content', icon: <IconContent size={13} /> },
          { id: 'style', label: 'Style', icon: <IconSliders size={13} /> },
          { id: 'motion', label: 'Motion', icon: <IconMotion size={13} /> },
          { id: 'ai', label: 'AI', icon: <IconSparkle size={13} /> },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            title={tab.label}
            aria-label={tab.label}
            aria-selected={inspectorTab === tab.id}
            className={inspectorTab === tab.id ? 'active' : ''}
            onClick={() => setInspectorTab(tab.id)}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {inspectorTab === 'content' && (
        <div className="rgmx-ed-insp-body">
          {node.name === 'component' && (
            <ComponentInstanceControls
              node={node}
              client={client}
              onUpdateSettings={(patch) => updateElementSettings(node.id, patch)}
              onNotify={onNotify}
            />
          )}
          {(node.name === 'form' || node.name === 'form-field-group') && (
            <FormQuickFields formId={node.id} />
          )}
          <label className="rgmx-ed-ctrl">
            <span>Label</span>
            <input value={node.label} onChange={(e) => updateElementLabel(node.id, e.target.value)} />
          </label>
          <label className="rgmx-ed-ctrl">
            <span>HTML Tag</span>
            <input
              value={typeof node.settings.tag === 'string' ? node.settings.tag : ''}
              placeholder="section / div / h1 / p"
              onChange={(e) => updateElementSettings(node.id, { tag: e.target.value })}
            />
          </label>
          <label className="rgmx-ed-ctrl">
            <span>Custom HTML ID</span>
            <input
              value={typeof node.settings._cssId === 'string' ? node.settings._cssId : ''}
              placeholder={node.id}
              onChange={(e) => updateElementSettings(node.id, { _cssId: e.target.value })}
            />
          </label>
          <SchemaContentControls
            node={node}
            schema={activeSchema}
            onUpdateSettings={(patch) => updateElementSettings(node.id, patch)}
          />
          <ConditionsControl
            value={node.settings._conditions}
            onChange={(next) => updateElementSettings(node.id, { _conditions: next })}
          />
          <InteractionsControl
            value={node.settings._interactions}
            onChange={(next) => updateElementSettings(node.id, { _interactions: next })}
          />
        </div>
      )}

      {inspectorTab === 'style' && (
        <div className="rgmx-ed-insp-body">
          <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--rgmx-ui-border)' }}>
            <SearchInput
              value={styleSearch}
              onValueChange={setStyleSearch}
              placeholder="Search style controls (e.g. flex, radius, blur)..."
            />
          </div>
          {(activePseudo === '::before' || activePseudo === '::after') && (
            <label className="rgmx-ed-ctrl" style={{ padding: '6px 10px' }}>
              <span>Pseudo Content ({activePseudo})</span>
              <input
                value={typeof read('_content') === 'string' ? (read('_content') as string) : ''}
                placeholder='""'
                onChange={(e) => patchActiveStyle({ _content: e.target.value })}
              />
            </label>
          )}
          {matchGroup('layout display flex grid gap margin padding width height sizing position z-index overflow') && (
            <LayoutControlGroup
              read={read}
              readEffective={readEffective}
              parentIsGrid={parentIsGrid}
              scope={scope}
              forceOpen={styleSearch.trim() !== ''}
              showGridOverlay={showGridOverlay}
              onPatch={patchActiveStyle}
              onReset={resetActiveStyleKeys}
              onToggleGridOverlay={setShowGridOverlay}
            />
          )}
          {matchGroup('typography font color size weight line height letter spacing align transform decoration') && (
            <TypographyControlGroup read={read} scope={scope} forceOpen={styleSearch.trim() !== ''} onPatch={patchActiveStyle} onReset={resetActiveStyleKeys} />
          )}
          {matchGroup('background color gradient overlay image size repeat position') && (
            <BackgroundControlGroup read={read} scope={scope} forceOpen={styleSearch.trim() !== ''} onPatch={patchActiveStyle} onReset={resetActiveStyleKeys} />
          )}
          {matchGroup('border width style color radius corner box shadow') && (
            <BorderShadowControlGroup read={read} scope={scope} forceOpen={styleSearch.trim() !== ''} onPatch={patchActiveStyle} onReset={resetActiveStyleKeys} />
          )}
          {matchGroup('transform filter backdrop blur blend mode transition cursor effects') && (
            <TransformFilterControlGroup read={read} scope={scope} forceOpen={styleSearch.trim() !== ''} onPatch={patchActiveStyle} onReset={resetActiveStyleKeys} />
          )}
          {matchGroup('custom css attributes root') && (
            <AccordionGroup
              title="Custom CSS & Attributes"
              forceOpen={styleSearch.trim() !== ''}
              hasActive={Boolean(read('_cssCustom'))}
              scope={scope}
            >
              <label className="rgmx-ed-ctrl">
                <span>
                  Custom CSS (%root% = {activeClass ? `.${activeClass.name}` : `#${node.id}`}; top-level blocks supported)
                </span>
                <textarea
                  rows={5}
                  className="rgmx-ed-mono"
                  placeholder={`%root% { ... }\n/* or plain declarations */`}
                  value={typeof read('_cssCustom') === 'string' ? (read('_cssCustom') as string) : ''}
                  onChange={(e) => patchActiveStyle({ _cssCustom: e.target.value })}
                />
              </label>
              <CustomAttributesControl
                attributes={Array.isArray(node.settings._attributes) ? node.settings._attributes : []}
                onChange={(next) => updateElementSettings(node.id, { _attributes: next })}
              />
            </AccordionGroup>
          )}
        </div>
      )}

      {inspectorTab === 'motion' && (
        <div className="rgmx-ed-insp-body">
          <MotionControlGroup elementId={node.id} />
        </div>
      )}

      {inspectorTab === 'ai' && (
        <div className="rgmx-ed-insp-body">
          <AgentPromptBox
            client={client}
            pageId={pageId}
            node={node}
            aiConfigured={aiConfigured}
            aiModel={aiModel}
            adminUrl={adminUrl}
            onSyncFromServer={onSyncFromServer}
          />
        </div>
      )}
    </aside>
  );
}
