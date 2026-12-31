import { useEffect } from 'react';
import type { ElementNode } from '@shared/element';
import type { RagnamoxApiClient } from '@shared/apiClient';
import {
  getComicSansRoast,
  getDeepNestingRoast,
  getImportantCssRoast,
  getMidnightMessage,
  getZIndexRoast,
  setPersonalityJokes,
} from '@shared/personality/roasts';
import { useEditorStore } from '../../store/useEditorStore';

interface UseBuilderPersonalityArgs {
  client: RagnamoxApiClient;
  clientMode: boolean;
  initialJokes: string[];
  jokesNeedsRefresh: boolean;
  showToast: (kind: 'ok' | 'error', text: string) => void;
}

function getRoastMessage(sel: ElementNode, prevSel: ElementNode | null, byId: Record<string, ElementNode>): string | null {
  const s = sel.settings;
  if (s._zIndex !== undefined && s._zIndex !== prevSel?.settings._zIndex) {
    const msg = getZIndexRoast(s._zIndex as string | number, false);
    if (msg) return msg;
  }
  if (typeof s._cssCustom === 'string' && s._cssCustom !== prevSel?.settings._cssCustom) {
    const msg = getImportantCssRoast(s._cssCustom, false);
    if (msg) return msg;
  }
  if (typeof s._fontFamily === 'string' && s._fontFamily !== prevSel?.settings._fontFamily) {
    const msg = getComicSansRoast(s._fontFamily, false);
    if (msg) return msg;
  }
  let depth = 0;
  let cursor: ElementNode | undefined = sel;
  const seen = new Set<string>();
  while (cursor && cursor.parent !== '0' && !seen.has(cursor.id)) {
    seen.add(cursor.id);
    depth += 1;
    cursor = byId[cursor.parent];
  }
  return getDeepNestingRoast(depth, false);
}

export function useBuilderPreloader(): void {
  useEffect(() => {
    const preloader = document.getElementById('rgmx-builder-preloader');
    if (!preloader) return;
    let removeTimer = 0;
    const raf1 = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        preloader.classList.add('is-done');
        preloader.setAttribute('aria-busy', 'false');
        // eslint-disable-next-line no-restricted-syntax -- fade-out removal timer cleaned up on unmount
        removeTimer = window.setTimeout(() => {
          preloader.remove();
          document.getElementById('rgmx-preloader-css')?.remove();
        }, 320);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (removeTimer) window.clearTimeout(removeTimer);
    };
  }, []);
}

export function useBuilderPersonality({
  client,
  clientMode,
  initialJokes,
  jokesNeedsRefresh,
  showToast,
}: UseBuilderPersonalityArgs): void {
  useEffect(() => {
    if (clientMode) return;
    if (initialJokes.length > 0) setPersonalityJokes(initialJokes);

    let midnightTimer = 0;
    let refreshTimer = 0;
    let cancelled = false;

    const midnight = getMidnightMessage(false);
    if (midnight) {
      // eslint-disable-next-line no-restricted-syntax -- deferred toast cleared in effect cleanup
      midnightTimer = window.setTimeout(() => showToast('ok', midnight), 1400);
    }

    if (jokesNeedsRefresh) {
      const doRefresh = () => {
        if (cancelled) return;
        void client
          .post<{ ok: boolean; jokes?: string[] }>('/personality/jokes/refresh', {})
          .then((res) => {
            if (!cancelled && res.ok && Array.isArray(res.jokes) && res.jokes.length > 0) {
              setPersonalityJokes(res.jokes);
            }
          })
          .catch(() => undefined);
      };
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
      if (ric) ric(doRefresh);
      // eslint-disable-next-line no-restricted-syntax -- idle fallback timer cleared in effect cleanup
      else refreshTimer = window.setTimeout(doRefresh, 2000);
    }

    const unsub = useEditorStore.subscribe((next, prev) => {
      if (next.clientMode || next.elementsById === prev.elementsById) return;
      const sel = next.selectedId ? next.elementsById[next.selectedId] : null;
      if (!sel) return;
      const prevSel = prev.selectedId ? prev.elementsById[prev.selectedId] : null;
      if (sel === prevSel) return;
      const msg = getRoastMessage(sel, prevSel ?? null, next.elementsById);
      if (msg) showToast('ok', msg);
    });

    return () => {
      cancelled = true;
      if (midnightTimer) window.clearTimeout(midnightTimer);
      if (refreshTimer) window.clearTimeout(refreshTimer);
      unsub();
    };
  }, [client, clientMode, initialJokes, jokesNeedsRefresh, showToast]);
}
