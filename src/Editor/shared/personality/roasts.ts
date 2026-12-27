const firedRoasts = new Set<string>();
let cachedJokes: string[] = [];
let saveCount = 0;
let idleSaveCount = 0;
let lastAckIdx = -1;

const SAVE_ACKS = [
  'Nice!',
  'Clean.',
  'Solid.',
  'Crisp.',
  'Ship it.',
  'Smooth.',
  'Spot on.',
  'Well played.',
  'Slick.',
  'Tidy.',
  'On point.',
  'Good stuff.',
  'Locked in.',
  'Not bad.',
] as const;

export function pickSaveAck(clientMode: boolean): string {
  if (clientMode) return 'Saved';
  let idx = Math.floor(Math.random() * SAVE_ACKS.length);
  if (SAVE_ACKS.length > 1 && idx === lastAckIdx) {
    idx = (idx + 1) % SAVE_ACKS.length;
  }
  lastAckIdx = idx;
  return `Saved · ${SAVE_ACKS[idx] ?? 'Done.'}`;
}

export function setPersonalityJokes(jokes: string[]): void {
  cachedJokes = jokes.filter((j) => typeof j === 'string' && j.trim() !== '');
}

export function pickCachedJoke(): string | null {
  if (cachedJokes.length === 0) return null;
  const idx = Math.floor(Math.random() * cachedJokes.length);
  return cachedJokes[idx] ?? null;
}

export function nextSaveJoke(clientMode: boolean): string | null {
  if (clientMode) return null;
  saveCount += 1;
  if (saveCount % 3 !== 0) return null;
  return pickCachedJoke();
}

export function getCleanSaveSpamMessage(clientMode: boolean): string | null {
  if (clientMode) return null;
  idleSaveCount += 1;
  if (idleSaveCount === 2) return 'Already saved. Relax.';
  if (idleSaveCount === 4) return 'Still saved. Your trust issues are noted.';
  return null;
}

export function resetCleanSaveSpam(): void {
  idleSaveCount = 0;
}

export function getMidnightMessage(clientMode: boolean, hour = new Date().getHours()): string | null {
  if (clientMode || firedRoasts.has('midnight')) return null;
  if (hour >= 1 && hour < 4) {
    firedRoasts.add('midnight');
    return 'Building after midnight? Save often.';
  }
  return null;
}

export function getZIndexRoast(value: string | number, clientMode: boolean): string | null {
  if (clientMode || firedRoasts.has('zindex')) return null;
  const n = Number(value);
  if (Number.isFinite(n) && n >= 9999) {
    firedRoasts.add('zindex');
    return `z-index: ${n}. Bold strategy. Good luck debugging that next month.`;
  }
  return null;
}

export function getImportantCssRoast(css: string, clientMode: boolean): string | null {
  if (clientMode || firedRoasts.has('important')) return null;
  if (/!\s*important\b/i.test(css)) {
    firedRoasts.add('important');
    return "!important detected. We'll pretend we didn't see that.";
  }
  return null;
}

export function getDeepNestingRoast(depth: number, clientMode: boolean): string | null {
  if (clientMode || firedRoasts.has('nesting')) return null;
  if (depth >= 8) {
    firedRoasts.add('nesting');
    return `${depth} nested elements. Somewhere a browser engine just sighed.`;
  }
  return null;
}

export function getComicSansRoast(fontFamily: string, clientMode: boolean): string | null {
  if (clientMode || firedRoasts.has('comic_sans')) return null;
  if (/comic\s*sans/i.test(fontFamily)) {
    firedRoasts.add('comic_sans');
    return "Comic Sans. Bold choice — hope it's intentional.";
  }
  return null;
}

export function getLightModePrankMessage(clicks: number): {
  message: string;
  flash: boolean;
  label: string;
} {
  if (clicks <= 1) {
    return { message: 'Only psycho using light mode.', flash: false, label: 'Light Mode' };
  }
  if (clicks === 2) {
    return { message: 'Still no. Save your retinas.', flash: false, label: 'Light Mode' };
  }
  if (clicks === 3) {
    return { message: "Fine. Here's your light mode.", flash: true, label: 'Dark Mode (Correct)' };
  }
  return { message: 'Nope. Staying dark.', flash: false, label: 'Dark Mode (Correct)' };
}

export function resetRoastsForTest(): void {
  firedRoasts.clear();
  cachedJokes = [];
  saveCount = 0;
  idleSaveCount = 0;
}
