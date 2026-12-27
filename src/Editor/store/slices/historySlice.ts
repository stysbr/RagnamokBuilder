import type { Draft } from 'immer';
import type { EditorStoreState, HistorySnapshot, StoreSet } from '../storeTypes';

const MAX_HISTORY = 40;
let lastHistoryPushAt = 0;

export function pushHistory(state: Draft<EditorStoreState>, force = false): void {
  const now = Date.now();
  if (!force && now - lastHistoryPushAt < 450 && state.historyPast.length > 0) {
    lastHistoryPushAt = now;
    return;
  }
  lastHistoryPushAt = now;
  const snap: HistorySnapshot = JSON.parse(
    JSON.stringify({
      elementsById: state.elementsById,
      rootIds: state.rootIds,
      globalClasses: state.globalStyles.globalClasses,
    }),
  );
  state.historyPast.push(snap);
  if (state.historyPast.length > MAX_HISTORY) state.historyPast.shift();
  state.historyFuture = [];
}

export function createHistoryActions(set: StoreSet) {
  return {
    undo: () =>
      set((state) => {
        const prev = state.historyPast.pop();
        if (!prev) return;
        state.historyFuture.push(
          JSON.parse(
            JSON.stringify({
              elementsById: state.elementsById,
              rootIds: state.rootIds,
              globalClasses: state.globalStyles.globalClasses,
            }),
          ),
        );
        state.elementsById = prev.elementsById;
        state.rootIds = prev.rootIds;
        if (prev.globalClasses) {
          state.globalStyles.globalClasses = prev.globalClasses;
        }
        state.dirty = true;
      }),

    redo: () =>
      set((state) => {
        const next = state.historyFuture.pop();
        if (!next) return;
        state.historyPast.push(
          JSON.parse(
            JSON.stringify({
              elementsById: state.elementsById,
              rootIds: state.rootIds,
              globalClasses: state.globalStyles.globalClasses,
            }),
          ),
        );
        state.elementsById = next.elementsById;
        state.rootIds = next.rootIds;
        if (next.globalClasses) {
          state.globalStyles.globalClasses = next.globalClasses;
        }
        state.dirty = true;
      }),
  };
}
