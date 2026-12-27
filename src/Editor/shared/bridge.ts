import type { ElementNode } from './element';
import type { GlobalStylesState } from './style';

export type ShellToCanvasMessage =
  | { type: 'RGM_SYNC_STATE'; elements: ElementNode[]; globalStyles: GlobalStylesState; selectedId: string | null }
  | { type: 'RGM_SELECT'; id: string | null };

export type CanvasToShellMessage =
  | { type: 'RGM_CANVAS_READY' }
  | { type: 'RGM_NODE_CLICKED'; id: string }
  | { type: 'RGM_NODE_TEXT_EDITED'; id: string; text: string };
