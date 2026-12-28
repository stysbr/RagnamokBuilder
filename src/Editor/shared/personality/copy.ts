export type CopyKey =
  | 'saveSuccess'
  | 'saveError'
  | 'alreadySaved'
  | 'deleteToast'
  | 'syncSuccess'
  | 'syncError'
  | 'unsavedTitle'
  | 'unsavedBody'
  | 'emptyCanvasHint'
  | 'midnightHint';

interface CopyEntry {
  client: string;
  ragnamox: string;
}

const COPY_MAP: Record<CopyKey, CopyEntry> = {
  saveSuccess: {
    client: 'Saved successfully.',
    ragnamox: 'Saved. Try not to break it again.',
  },
  saveError: {
    client: 'Save failed: {reason}',
    ragnamox: 'Save failed ({reason}). Panic calmly.',
  },
  alreadySaved: {
    client: 'No unsaved changes.',
    ragnamox: 'Already saved. Relax.',
  },
  deleteToast: {
    client: 'Element deleted.',
    ragnamox: 'Deleted. Gone. (Ctrl+Z if you lied.)',
  },
  syncSuccess: {
    client: 'Synced latest changes from server.',
    ragnamox: "Synced from server. Let's see what the agent did.",
  },
  syncError: {
    client: 'Sync failed: {reason}',
    ragnamox: 'Sync failed ({reason}). The server had a moment.',
  },
  unsavedTitle: {
    client: 'Unsaved Changes',
    ragnamox: 'Leaving Without Saving?',
  },
  unsavedBody: {
    client: 'You have unsaved changes. If you leave now, your changes will be lost.',
    ragnamox: 'You have unsaved changes. Close now and they vanish into the void.',
  },
  emptyCanvasHint: {
    client: 'Click on any element to add it to your canvas.',
    ragnamox: 'Blank canvas. Add a section before it stares back.',
  },
  midnightHint: {
    client: '',
    ragnamox: 'Building after midnight? Save often.',
  },
};

export function getCopy(
  key: CopyKey,
  clientMode: boolean,
  params?: Record<string, string | number>,
): string {
  const entry = COPY_MAP[key];
  let template = clientMode ? entry.client : entry.ragnamox;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      template = template.replaceAll(`{${k}}`, String(v));
    }
  }
  return template;
}
