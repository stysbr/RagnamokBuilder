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
  ragnamok: string;
}

const COPY_MAP: Record<CopyKey, CopyEntry> = {
  saveSuccess: {
    client: 'Saved successfully.',
    ragnamok: 'Saved. Try not to break it again.',
  },
  saveError: {
    client: 'Save failed: {reason}',
    ragnamok: 'Save failed ({reason}). Panic calmly.',
  },
  alreadySaved: {
    client: 'No unsaved changes.',
    ragnamok: 'Already saved. Relax.',
  },
  deleteToast: {
    client: 'Element deleted.',
    ragnamok: 'Deleted. Gone. (Ctrl+Z if you lied.)',
  },
  syncSuccess: {
    client: 'Synced latest changes from server.',
    ragnamok: "Synced from server. Let's see what the agent did.",
  },
  syncError: {
    client: 'Sync failed: {reason}',
    ragnamok: 'Sync failed ({reason}). The server had a moment.',
  },
  unsavedTitle: {
    client: 'Unsaved Changes',
    ragnamok: 'Leaving Without Saving?',
  },
  unsavedBody: {
    client: 'You have unsaved changes. If you leave now, your changes will be lost.',
    ragnamok: 'You have unsaved changes. Close now and they vanish into the void.',
  },
  emptyCanvasHint: {
    client: 'Click on any element to add it to your canvas.',
    ragnamok: 'Blank canvas. Add a section before it stares back.',
  },
  midnightHint: {
    client: '',
    ragnamok: 'Building after midnight? Save often.',
  },
};

export function getCopy(
  key: CopyKey,
  clientMode: boolean,
  params?: Record<string, string | number>,
): string {
  const entry = COPY_MAP[key];
  let template = clientMode ? entry.client : entry.ragnamok;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      template = template.replaceAll(`{${k}}`, String(v));
    }
  }
  return template;
}
