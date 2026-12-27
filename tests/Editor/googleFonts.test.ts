import { describe, expect, it } from 'vitest';
import { detectLocalFontFormat, genericFallbackForCategory } from '@shared/googleFonts';

describe('googleFonts helpers', () => {
  it('detects local font format from URL path ignoring query and hash', () => {
    expect(detectLocalFontFormat('https://example.com/fonts/inter.woff2')).toBe('woff2');
    expect(detectLocalFontFormat('https://example.com/fonts/inter.woff?v=2#top')).toBe('woff');
    expect(detectLocalFontFormat('https://example.com/fonts/MyFont.TTF')).toBe('truetype');
    expect(detectLocalFontFormat('https://example.com/fonts/MyFont.otf?cache=1')).toBe('opentype');
  });

  it('returns appropriate generic CSS fallback for font categories', () => {
    expect(genericFallbackForCategory('serif')).toBe('serif');
    expect(genericFallbackForCategory('mono')).toBe('monospace');
    expect(genericFallbackForCategory('sans')).toBe('sans-serif');
    expect(genericFallbackForCategory('display')).toBe('sans-serif');
    expect(genericFallbackForCategory(undefined)).toBe('sans-serif');
  });
});
