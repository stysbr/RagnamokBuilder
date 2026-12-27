import { beforeEach, describe, expect, it } from 'vitest';
import { getCopy } from '@shared/personality/copy';
import {
  getCleanSaveSpamMessage,
  getComicSansRoast,
  getDeepNestingRoast,
  getImportantCssRoast,
  getLightModePrankMessage,
  getMidnightMessage,
  getZIndexRoast,
  nextSaveJoke,
  pickSaveAck,
  resetRoastsForTest,
  setPersonalityJokes,
} from '@shared/personality/roasts';

describe('Ragnamok Personality', () => {
  beforeEach(() => {
    resetRoastsForTest();
  });

  it('switches cleanly between Ragnamok dry tone and Client Mode professional copy', () => {
    expect(getCopy('saveSuccess', true)).toBe('Saved successfully.');
    expect(getCopy('saveSuccess', false)).toContain('Saved.');
    expect(getCopy('unsavedTitle', true)).toBe('Unsaved Changes');
    expect(getCopy('unsavedTitle', false)).toBe('Leaving Without Saving?');
    expect(getCopy('saveError', false, { reason: 'HTTP 500' })).toContain('HTTP 500');
  });

  it('completely disables jokes and roasts in Client Mode', () => {
    setPersonalityJokes(['Classic dev joke.']);
    expect(nextSaveJoke(true)).toBeNull();
    expect(getCleanSaveSpamMessage(true)).toBeNull();
    expect(getMidnightMessage(true, 2)).toBeNull();
    expect(getZIndexRoast(99999, true)).toBeNull();
    expect(getImportantCssRoast('color: red !important;', true)).toBeNull();
    expect(getDeepNestingRoast(10, true)).toBeNull();
    expect(getComicSansRoast('Comic Sans MS', true)).toBeNull();
  });

  it('fires each UX roast at most once per session', () => {
    expect(getZIndexRoast(99999, false)).toContain('99999');
    expect(getZIndexRoast(99999, false)).toBeNull();

    expect(getImportantCssRoast('display: block !important;', false)).toContain('!important');
    expect(getImportantCssRoast('color: blue !important;', false)).toBeNull();

    expect(getComicSansRoast('Comic Sans MS', false)).toContain('Comic Sans');
    expect(getComicSansRoast('Comic Sans MS', false)).toBeNull();

    expect(getDeepNestingRoast(8, false)).toContain('8 nested');
    expect(getDeepNestingRoast(9, false)).toBeNull();

    expect(getMidnightMessage(false, 2)).toContain('midnight');
    expect(getMidnightMessage(false, 2)).toBeNull();
  });

  it('escalates Light Mode prank cleanly', () => {
    expect(getLightModePrankMessage(1).message).toBe('Only psycho using light mode.');
    expect(getLightModePrankMessage(2).flash).toBe(false);
    expect(getLightModePrankMessage(3).flash).toBe(true);
    expect(getLightModePrankMessage(4).label).toBe('Dark Mode (Correct)');
  });

  it('returns concise Bricks-style save acknowledgements without repeating consecutively', () => {
    expect(pickSaveAck(true)).toBe('Saved');
    const first = pickSaveAck(false);
    const second = pickSaveAck(false);
    expect(first.startsWith('Saved · ')).toBe(true);
    expect(second.startsWith('Saved · ')).toBe(true);
    expect(second).not.toBe(first);
  });
});
