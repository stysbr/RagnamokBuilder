import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RagnamoxApiClient } from '@shared/apiClient';
import type { ElementNode, ElementSchema } from '@shared/element';
import type { GlobalStylesState } from '@shared/style';
import type { MotionTimeline } from '@shared/motion';
import type { ReusableComponent } from '@shared/component';
import type { CptSchemaState } from '@shared/cpt';
import type { PageSeoSettings } from '@shared/pageSettings';
import { useEditorStore } from '../store/useEditorStore';
import { BuilderLayout } from './BuilderLayout';
import './editor-shell.css';

interface EditorBootData {
  pageId: number;
  pageTitle: string;
  adminUrl: string;
  viewUrl: string;
  restUrl: string;
  nonce: string;
  elements: ElementNode[];
  schemas: ElementSchema[];
  globalStyles: GlobalStylesState;
  cptSchema?: CptSchemaState;
  pageSettings?: Partial<PageSeoSettings>;
  canUnfilteredHtml?: boolean;
  clientMode?: boolean;
  clientModeLocked?: boolean;
  jokes?: string[];
  jokesNeedsRefresh?: boolean;
  aiConfigured?: boolean;
  aiProvider?: string;
  aiModel?: string;
  timelines?: MotionTimeline[];
  components?: ReusableComponent[];
}

const rootEl = document.getElementById('ragnamox-editor-root');
if (rootEl) {
  const raw = rootEl.getAttribute('data-boot');
  if (raw) {
    const boot = JSON.parse(raw) as EditorBootData;
    const client = new RagnamoxApiClient({ restUrl: boot.restUrl, nonce: boot.nonce });
    useEditorStore.getState().hydrate({
      pageId: boot.pageId,
      pageTitle: boot.pageTitle,
      elements: boot.elements,
      globalStyles: boot.globalStyles,
      cptSchema: boot.cptSchema,
      pageSettings: boot.pageSettings,
      canUnfilteredHtml: boot.canUnfilteredHtml,
      clientMode: boot.clientMode,
      clientModeLocked: boot.clientModeLocked,
      timelines: boot.timelines ?? [],
      components: boot.components ?? [],
    });

    createRoot(rootEl).render(
      <StrictMode>
        <BuilderLayout
          client={client}
          schemas={boot.schemas}
          adminUrl={boot.adminUrl || '/wp-admin/'}
          viewUrl={boot.viewUrl || '/'}
          initialJokes={boot.clientMode ? [] : (boot.jokes ?? [])}
          jokesNeedsRefresh={boot.clientMode ? false : Boolean(boot.jokesNeedsRefresh)}
          aiConfigured={Boolean(boot.aiConfigured)}
          aiModel={boot.aiModel}
        />
      </StrictMode>,
    );
  }
}
