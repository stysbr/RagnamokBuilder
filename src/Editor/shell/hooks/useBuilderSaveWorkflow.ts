import { useCallback } from 'react';
import type { ElementNode } from '@shared/element';
import type { GlobalStylesState } from '@shared/style';
import type { MotionTimeline } from '@shared/motion';
import type { ReusableComponent } from '@shared/component';
import type { CptSchemaState } from '@shared/cpt';
import type { PageSeoSettings } from '@shared/pageSettings';
import type { RagnamoxApiClient } from '@shared/apiClient';
import { getCopy } from '@shared/personality/copy';
import { getCleanSaveSpamMessage, pickSaveAck, resetCleanSaveSpam } from '@shared/personality/roasts';
import { useEditorStore } from '../../store/useEditorStore';

type NotifyFn = (kind: 'ok' | 'error', text: string) => void;

interface UseBuilderSaveWorkflowArgs {
  client: RagnamoxApiClient;
  pageId: number;
  showToast: NotifyFn;
}

async function saveFullPage(client: RagnamoxApiClient, pageId: number, markClean: () => void, showToast: NotifyFn): Promise<void> {
  const state = useEditorStore.getState();
  await Promise.all([
    client.post(`/pages/${pageId}/content`, { elements: state.getElementsArray() }),
    client.post(`/pages/${pageId}/timelines`, { timelines: state.timelines }),
  ]);
  const settingsPayload: Partial<PageSeoSettings> = state.canUnfilteredHtml
    ? state.pageSettings
    : (() => {
        const { page_head_code: _omit, ...rest } = state.pageSettings;
        return rest;
      })();
  const styleResults = await Promise.allSettled([
    client.post(`/pages/${pageId}/settings`, { settings: settingsPayload }),
    client.post('/styles/global-classes', { classes: state.globalStyles.globalClasses }),
    client.post('/styles/variables', { variables: state.globalStyles.variables }),
    client.post('/styles/palettes', { palettes: state.globalStyles.palettes }),
    client.post('/styles/theme-styles', { themeStyles: state.globalStyles.themeStyles }),
    client.post('/styles/breakpoints', { breakpoints: state.globalStyles.breakpoints }),
    client.post('/styles/fonts', { fonts: state.globalStyles.fonts ?? [] }),
  ]);
  const failedStyles = styleResults.filter((r) => r.status === 'rejected');
  if (failedStyles.length > 0) {
    showToast('error', `Page saved, but ${failedStyles.length} settings/global style update(s) were rejected (check JSON-LD or permissions).`);
    return;
  }
  markClean();
  showToast('ok', pickSaveAck(false));
}

async function executeSave(
  client: RagnamoxApiClient,
  pageId: number,
  markClean: () => void,
  upsertComponentLocal: (c: ReusableComponent) => void,
  showToast: NotifyFn,
): Promise<void> {
  const state = useEditorStore.getState();
  if (state.clientMode) {
    await client.post(`/pages/${pageId}/content`, { elements: state.getElementsArray() });
    markClean();
    showToast('ok', getCopy('saveSuccess', true));
    return;
  }
  if (state.editingComponentId) {
    const master = state.components.find((c) => c.id === state.editingComponentId);
    if (!master) return;
    const updated: ReusableComponent = { ...master, elements: state.getElementsArray() };
    upsertComponentLocal(updated);
    await client.post('/components', { component: updated });
    markClean();
    showToast('ok', `Component "${updated.name}" saved & synced across site.`);
    return;
  }
  await saveFullPage(client, pageId, markClean, showToast);
}

async function reloadFromServer(client: RagnamoxApiClient, pageId: number, showToast: NotifyFn): Promise<void> {
  const [contentRes, stylesRes, timelinesRes, compsRes, settingsRes, cptRes] = await Promise.all([
    client.get<{ postId: number; title: string; elements: ElementNode[] }>(`/pages/${pageId}/content`),
    client.get<GlobalStylesState>('/styles/global').catch(() => null),
    client.get<{ timelines: MotionTimeline[] }>(`/pages/${pageId}/timelines`).catch(() => null),
    client.get<{ components: ReusableComponent[] }>('/components').catch(() => null),
    client.get<{ settings: Partial<PageSeoSettings>; canUnfilteredHtml?: boolean }>(`/pages/${pageId}/settings`).catch(() => null),
    client.get<CptSchemaState>('/post-types').catch(() => null),
  ]);
  const current = useEditorStore.getState();
  current.hydrate({
    pageId: contentRes.postId,
    pageTitle: contentRes.title,
    elements: contentRes.elements,
    globalStyles: stylesRes ?? current.globalStyles,
    cptSchema: cptRes ?? current.cptSchema,
    pageSettings: settingsRes?.settings ?? current.pageSettings,
    canUnfilteredHtml: settingsRes?.canUnfilteredHtml ?? current.canUnfilteredHtml,
    timelines: timelinesRes?.timelines ?? current.timelines,
    components: compsRes?.components ?? current.components,
  });
  showToast('ok', getCopy('syncSuccess', current.clientMode));
}

export function useBuilderSaveWorkflow({ client, pageId, showToast }: UseBuilderSaveWorkflowArgs) {
  const setSaving = useEditorStore((s) => s.setSaving);
  const markClean = useEditorStore((s) => s.markClean);
  const upsertComponentLocal = useEditorStore((s) => s.upsertComponentLocal);
  const convertElementToComponent = useEditorStore((s) => s.convertElementToComponent);

  const handleSave = useCallback(async () => {
    const preState = useEditorStore.getState();
    if (!preState.clientMode && !preState.dirty && !preState.editingComponentId) {
      showToast('ok', getCleanSaveSpamMessage(false) ?? getCopy('alreadySaved', false));
      return;
    }
    resetCleanSaveSpam();
    setSaving(true);
    try {
      await executeSave(client, pageId, markClean, upsertComponentLocal, showToast);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Save failed.';
      showToast('error', getCopy('saveError', useEditorStore.getState().clientMode, { reason: message }));
    } finally {
      setSaving(false);
    }
  }, [client, markClean, pageId, setSaving, showToast, upsertComponentLocal]);

  const handleReload = useCallback(async () => {
    try {
      await reloadFromServer(client, pageId, showToast);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sync failed.';
      showToast('error', getCopy('syncError', useEditorStore.getState().clientMode, { reason: message }));
    }
  }, [client, pageId, showToast]);

  const handleSaveAsComponent = useCallback(
    async (elementId: string) => {
      const state = useEditorStore.getState();
      if (state.editingComponentId) return;
      const target = state.elementsById[elementId];
      if (!target || target.name === 'component') return;
      const name = window.prompt('Component name:', target.label || target.name || 'Component');
      if (!name?.trim()) return;
      const created = convertElementToComponent(elementId, name);
      if (!created) return;
      try {
        await client.post('/components', { component: created });
        showToast('ok', `Saved as component "${created.name}".`);
      } catch {
        showToast('error', 'Created locally, server save failed.');
      }
    },
    [client, convertElementToComponent, showToast],
  );

  return { handleSave, handleReload, handleSaveAsComponent };
}
