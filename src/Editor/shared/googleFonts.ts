import type { CustomFontItem } from './style';

export interface GoogleFontMeta {
  family: string;
  category: 'sans' | 'serif' | 'display' | 'mono';
  variants?: string[];
}

export const AVAILABLE_WEIGHTS = ['100', '200', '300', '400', '500', '600', '700', '800', '900'] as const;

let fullCatalogPromise: Promise<GoogleFontMeta[]> | null = null;
let fullCatalogCache: GoogleFontMeta[] | null = null;

/**
 * Lazily load the full local Google Fonts catalog (~1,961 families, zero external API calls).
 */
export function loadAllGoogleFonts(): Promise<GoogleFontMeta[]> {
  if (fullCatalogCache) return Promise.resolve(fullCatalogCache);
  if (!fullCatalogPromise) {
    fullCatalogPromise = import('./google-fonts.min.json')
      .then((mod) => {
        const list = (mod.default ?? mod) as GoogleFontMeta[];
        fullCatalogCache = Array.isArray(list) ? list : POPULAR_GOOGLE_FONTS;
        return fullCatalogCache;
      })
      .catch(() => {
        fullCatalogPromise = null;
        return POPULAR_GOOGLE_FONTS;
      });
  }
  return fullCatalogPromise;
}

export function getCachedGoogleFonts(): GoogleFontMeta[] | null {
  return fullCatalogCache;
}

export function getNumericWeights(variants?: string[]): string[] {
  if (!variants || variants.length === 0) return ['300', '400', '500', '600', '700', '800'];
  const nums = new Set<string>();
  for (const v of variants) {
    const match = /^(\d{3})/.exec(v);
    if (match?.[1]) nums.add(match[1]);
  }
  const sorted = Array.from(nums).sort((a, b) => Number(a) - Number(b));
  return sorted.length > 0 ? sorted : ['400'];
}

export function defaultWeightsFor(variants?: string[]): string[] {
  const available = getNumericWeights(variants);
  const preferred = ['400', '500', '600', '700'].filter((w) => available.includes(w));
  return preferred.length > 0 ? preferred : [available[0] ?? '400'];
}

export function genericFallbackForCategory(category?: GoogleFontMeta['category']): string {
  if (category === 'serif') return 'serif';
  if (category === 'mono') return 'monospace';
  return 'sans-serif';
}

export function detectLocalFontFormat(src: string): string {
  const pathPart = src.split(/[?#]/, 1)[0]?.toLowerCase() ?? '';
  if (pathPart.endsWith('.woff2')) return 'woff2';
  if (pathPart.endsWith('.woff')) return 'woff';
  if (pathPart.endsWith('.ttf')) return 'truetype';
  if (pathPart.endsWith('.otf')) return 'opentype';
  return 'woff2';
}

export const POPULAR_GOOGLE_FONTS: GoogleFontMeta[] = [
  { family: 'Inter', category: 'sans' },
  { family: 'Plus Jakarta Sans', category: 'sans' },
  { family: 'DM Sans', category: 'sans' },
  { family: 'Manrope', category: 'sans' },
  { family: 'Outfit', category: 'sans' },
  { family: 'Space Grotesk', category: 'sans' },
  { family: 'Poppins', category: 'sans' },
  { family: 'Montserrat', category: 'sans' },
  { family: 'Roboto', category: 'sans' },
  { family: 'Open Sans', category: 'sans' },
  { family: 'Lato', category: 'sans' },
  { family: 'Nunito', category: 'sans' },
  { family: 'Work Sans', category: 'sans' },
  { family: 'Rubik', category: 'sans' },
  { family: 'Sora', category: 'sans' },
  { family: 'Instrument Sans', category: 'sans' },
  { family: 'Figtree', category: 'sans' },
  { family: 'Urbanist', category: 'sans' },
  { family: 'Red Hat Display', category: 'sans' },
  { family: 'Barlow', category: 'sans' },
  { family: 'Archivo', category: 'sans' },
  { family: 'Raleway', category: 'sans' },
  { family: 'Bricolage Grotesque', category: 'display' },
  { family: 'Syne', category: 'display' },
  { family: 'Bebas Neue', category: 'display' },
  { family: 'Oswald', category: 'display' },
  { family: 'Anton', category: 'display' },
  { family: 'Playfair Display', category: 'serif' },
  { family: 'Lora', category: 'serif' },
  { family: 'Merriweather', category: 'serif' },
  { family: 'Fraunces', category: 'serif' },
  { family: 'Cormorant Garamond', category: 'serif' },
  { family: 'DM Serif Display', category: 'serif' },
  { family: 'Libre Baskerville', category: 'serif' },
  { family: 'Instrument Serif', category: 'serif' },
  { family: 'JetBrains Mono', category: 'mono' },
  { family: 'Fira Code', category: 'mono' },
  { family: 'IBM Plex Mono', category: 'mono' },
  { family: 'Source Code Pro', category: 'mono' },
  { family: 'Space Mono', category: 'mono' },
];

export function buildGoogleFontsCssUrl(fonts: CustomFontItem[]): string {
  const familyWeights = new Map<string, Set<string>>();

  for (const font of fonts) {
    if (font.source !== 'google' || !font.family.trim()) continue;
    const family = font.family.trim();
    const bucket = familyWeights.get(family) ?? new Set<string>();
    const weights = Array.isArray(font.weights) && font.weights.length > 0
      ? font.weights
      : [font.weight || '400'];
    for (const w of weights) {
      if (/^\d{3}$/.test(w)) bucket.add(w);
    }
    if (bucket.size === 0) bucket.add('400');
    familyWeights.set(family, bucket);
  }

  if (familyWeights.size === 0) return '';

  const params: string[] = [];
  for (const [family, wSet] of familyWeights.entries()) {
    const encoded = encodeURIComponent(family).replace(/%20/g, '+');
    const sorted = Array.from(wSet).sort((a, b) => Number(a) - Number(b));
    params.push(`family=${encoded}:wght@${sorted.join(';')}`);
  }

  return `https://fonts.googleapis.com/css2?${params.join('&')}&display=swap`;
}
