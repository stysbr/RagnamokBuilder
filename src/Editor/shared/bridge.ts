import type { ElementNode } from './element';
import type { GlobalStylesState } from './style';

export type ShellToCanvasMessage =
  | { type: 'RGMX_SYNC_STATE'; elements: ElementNode[]; globalStyles: GlobalStylesState; selectedId: string | null }
  | { type: 'RGMX_SELECT'; id: string | null };

export type CanvasToShellMessage =
  | { type: 'RGMX_CANVAS_READY' }
  | { type: 'RGMX_NODE_CLICKED'; id: string }
  | { type: 'RGMX_NODE_TEXT_EDITED'; id: string; text: string };
