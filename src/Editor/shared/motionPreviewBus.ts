export type MotionPreviewCommand =
  | { type: 'play'; timelineId: string; fromTime?: number }
  | { type: 'pause' }
  | { type: 'restart'; timelineId: string }
  | { type: 'seek'; timelineId: string; time: number }
  | { type: 'stop' }
  | { type: 'previewTween'; timelineId: string; tweenId: string }
  | { type: 'previewDraft'; timeline: import('./motion').MotionTimeline };

export interface MotionPreviewStatus {
  playing: boolean;
  time: number;
  duration: number;
  timelineId: string | null;
}

type CommandListener = (cmd: MotionPreviewCommand) => void;
type StatusListener = (status: MotionPreviewStatus) => void;

const commandListeners = new Set<CommandListener>();
const statusListeners = new Set<StatusListener>();

export const motionPreviewBus = {
  dispatch(cmd: MotionPreviewCommand): void {
    for (const fn of commandListeners) fn(cmd);
  },
  subscribeCommand(fn: CommandListener): () => void {
    commandListeners.add(fn);
    return () => commandListeners.delete(fn);
  },
  emitStatus(status: MotionPreviewStatus): void {
    for (const fn of statusListeners) fn(status);
  },
  subscribeStatus(fn: StatusListener): () => void {
    statusListeners.add(fn);
    return () => statusListeners.delete(fn);
  },
};
