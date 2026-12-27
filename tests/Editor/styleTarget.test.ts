import { describe, expect, it } from 'vitest';
import { deleteScopedKey, patchScopedSettings, readInheritedValue, readScopedValue, sanitizePseudoSelector } from '@shared/styleTarget';

describe('styleTarget helpers', () => {
  it('reads, patches, and resets base, pseudo, and breakpoint overrides', () => {
    let settings: Record<string, unknown> = {};
    settings = patchScopedSettings(settings, { _color: '#fff' }, 'desktop', true, '');
    settings = patchScopedSettings(settings, { _color: '#3b82f6' }, 'desktop', true, ':hover');
    settings = patchScopedSettings(settings, { _fontSize: '14px' }, 'mobile_portrait', false, '');

    expect(readScopedValue(settings, '_color', 'desktop', true, '')).toBe('#fff');
    expect(readScopedValue(settings, '_color', 'desktop', true, ':hover')).toBe('#3b82f6');
    expect(readScopedValue(settings, '_fontSize', 'mobile_portrait', false, '')).toBe('14px');

    settings = deleteScopedKey(settings, '_color', 'desktop', true, ':hover');
    expect(readScopedValue(settings, '_color', 'desktop', true, ':hover')).toBeUndefined();
    expect(readScopedValue(settings, '_color', 'desktop', true, '')).toBe('#fff');
  });

  it('supports combined breakpoint + pseudo-state scoping without overwriting desktop pseudo', () => {
    let settings: Record<string, unknown> = {};
    settings = patchScopedSettings(settings, { _color: '#111' }, 'desktop', true, ':hover');
    settings = patchScopedSettings(settings, { _color: '#222' }, 'tablet_portrait', false, ':hover');

    expect(readScopedValue(settings, '_color', 'desktop', true, ':hover')).toBe('#111');
    expect(readScopedValue(settings, '_color', 'tablet_portrait', false, ':hover')).toBe('#222');

    settings = deleteScopedKey(settings, '_color', 'tablet_portrait', false, ':hover');
    expect(readScopedValue(settings, '_color', 'tablet_portrait', false, ':hover')).toBeUndefined();
    expect(readScopedValue(settings, '_color', 'desktop', true, ':hover')).toBe('#111');
  });

  it('resolves inherited display from desktop and global classes', () => {
    const base = { _display: 'flex' };
    expect(readInheritedValue(base, '_display', 'mobile_portrait', false, '')).toBe('flex');
    expect(readInheritedValue({}, '_display', 'mobile_portrait', false, '', [{ _display: 'grid' }])).toBe('grid');
  });

  it('sanitizes pseudo-classes, functional pseudos with spaces, and child/descendant selectors', () => {
    expect(sanitizePseudoSelector('hover')).toBe(':hover');
    expect(sanitizePseudoSelector(':focus')).toBe(':focus');
    expect(sanitizePseudoSelector('::before')).toBe('::before');
    expect(sanitizePseudoSelector('> a')).toBe('> a');
    expect(sanitizePseudoSelector('.btn')).toBe('.btn');
    expect(sanitizePseudoSelector('#icon')).toBe('#icon');
    expect(sanitizePseudoSelector('span')).toBe('span');
    expect(sanitizePseudoSelector('has(> img)')).toBe(':has(> img)');
    expect(sanitizePseudoSelector('not(.a .b)')).toBe(':not(.a .b)');
    expect(sanitizePseudoSelector('nth-child(2n+1)')).toBe(':nth-child(2n+1)');
  });
});
