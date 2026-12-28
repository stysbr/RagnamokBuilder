export interface AiToolAction {
  name: string;
  ok: boolean;
  args?: Record<string, unknown>;
}

const CURSOR_ID = 'rgmx-ai-ghost-cursor';
const PULSE_CLASS = 'rgmx-ai-pulse';
const MAX_HIGHLIGHTS = 4;
const STEP_MS = 680;

let activeRunId = 0;
let hideTimer: number | null = null;

function extractTargetIds(action: AiToolAction, fallbackId?: string): string[] {
  const args = action.args;
  const ids: string[] = [];

  if (args) {
    if (typeof args.element_id === 'string' && args.element_id.trim() !== '') {
      ids.push(args.element_id.trim());
    }
    if (Array.isArray(args.elements)) {
      for (const item of args.elements) {
        if (item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string') {
          const id = (item as { id: string }).id.trim();
          if (id !== '') ids.push(id);
        }
      }
    }
    if (ids.length === 0 && typeof args.parent_id === 'string' && args.parent_id !== '0') {
      ids.push(args.parent_id.trim());
    }
  }

  if (ids.length === 0 && fallbackId) {
    ids.push(fallbackId);
  }

  return ids;
}

function getOrCreateCursor(): HTMLElement {
  const existing = document.getElementById(CURSOR_ID);
  if (existing) return existing;

  const el = document.createElement('div');
  el.id = CURSOR_ID;
  el.className = 'rgmx-ai-cursor';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML =
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none">' +
    '<path d="M2 1.5L13.5 7L8.2 8.8L6.4 14L2 1.5Z" fill="#39ff66" stroke="#0a0c0e" stroke-width="1.2" stroke-linejoin="round"/>' +
    '</svg>' +
    '<span class="rgmx-ai-cursor__label">AI</span>';
  document.body.appendChild(el);
  return el;
}

function findCanvasTarget(id: string): { target: HTMLElement; frameOffset: { left: number; top: number } } | null {
  const selector = `[data-rgmx-id="${CSS.escape(id)}"]`;
  const iframes = document.querySelectorAll<HTMLIFrameElement>('iframe');
  for (const iframe of iframes) {
    try {
      const doc = iframe.contentDocument;
      const target = doc?.querySelector<HTMLElement>(selector);
      if (target) {
        const frameRect = iframe.getBoundingClientRect();
        return { target, frameOffset: { left: frameRect.left, top: frameRect.top } };
      }
    } catch {
      // ignore cross-origin iframes
    }
  }
  const fallback = document.querySelector<HTMLElement>(selector);
  return fallback ? { target: fallback, frameOffset: { left: 0, top: 0 } } : null;
}

function pulseElement(target: HTMLElement): void {
  target.classList.remove(PULSE_CLASS);
  // Force reflow only when re-pulsing the same node consecutively.
  void target.offsetWidth;
  target.classList.add(PULSE_CLASS);
  const prevOutline = target.style.outline;
  const prevOffset = target.style.outlineOffset;
  const prevTransition = target.style.transition;
  target.style.transition = 'outline-color 0.25s ease';
  target.style.outline = '2px solid #39ff66';
  target.style.outlineOffset = '2px';
  window.setTimeout(() => {
    target.classList.remove(PULSE_CLASS);
    target.style.outline = prevOutline;
    target.style.outlineOffset = prevOffset;
    target.style.transition = prevTransition;
  }, 950);
}

/**
 * Lightweight, non-blocking visual cue that scrolls to edited canvas nodes,
 * pulses an emerald outline, and glides a single pointer-events:none cursor.
 */
export function highlightAiActions(actions: AiToolAction[], fallbackElementId?: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (actions.length === 0) return;

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const steps: Array<{ id: string; label: string }> = [];
  const seen = new Set<string>();

  for (const action of actions) {
    if (!action.ok) continue;
    const targets = extractTargetIds(action, fallbackElementId);
    for (const id of targets) {
      if (seen.has(id)) continue;
      seen.add(id);
      steps.push({ id, label: `AI · ${action.name}` });
      if (steps.length >= MAX_HIGHLIGHTS) break;
    }
    if (steps.length >= MAX_HIGHLIGHTS) break;
  }

  if (steps.length === 0) return;

  const runId = ++activeRunId;
  if (hideTimer !== null) {
    window.clearTimeout(hideTimer);
    hideTimer = null;
  }

  const cursor = prefersReduced ? null : getOrCreateCursor();
  const labelEl = cursor?.querySelector('.rgmx-ai-cursor__label');

  steps.forEach((step, index) => {
    window.setTimeout(() => {
      if (runId !== activeRunId) return;

      const found = findCanvasTarget(step.id);
      if (!found) return;

      const { target, frameOffset } = found;
      target.scrollIntoView({
        block: 'center',
        inline: 'nearest',
        behavior: prefersReduced ? 'auto' : 'smooth',
      });
      pulseElement(target);

      if (cursor && labelEl) {
        const rect = target.getBoundingClientRect();
        const x = Math.min(
          window.innerWidth - 160,
          Math.max(12, frameOffset.left + rect.left + Math.min(rect.width * 0.5, 140)),
        );
        const y = Math.min(
          window.innerHeight - 40,
          Math.max(12, frameOffset.top + rect.top + Math.min(rect.height * 0.5, 36)),
        );
        labelEl.textContent = step.label;
        cursor.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
        cursor.classList.add('is-visible');
      }
    }, index * STEP_MS);
  });

  if (cursor) {
    hideTimer = window.setTimeout(() => {
      if (runId !== activeRunId) return;
      cursor.classList.remove('is-visible');
    }, steps.length * STEP_MS + 900);
  }
}
