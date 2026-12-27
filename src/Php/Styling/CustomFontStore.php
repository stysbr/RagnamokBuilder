<?php
declare(strict_types=1);

namespace Ragnamok\Styling;


if (!defined('ABSPATH')) {
    exit;
}
final class CustomFontStore
{
    public const OPTION_NAME = 'ragnamok_custom_fonts';

    /**
     * @return list<array<string, mixed>>
     */
    public function getAll(): array
    {
        $stored = get_option(self::OPTION_NAME, []);
        return is_array($stored) ? array_values($stored) : [];
    }

    /**
     * @param list<array<string, mixed>> $fonts
     */
    public function save(array $fonts): bool
    {
        $normalized = [];
        foreach ($fonts as $font) {
            if (!is_array($font)) {
                continue;
            }
            $source = ($font['source'] ?? 'local') === 'google' ? 'google' : 'local';
            $family = isset($font['family']) && is_string($font['family'])
                ? trim(preg_replace('/[^a-zA-Z0-9\s\-_]/', '', $font['family']) ?? '')
                : '';
            if ($family === '') {
                continue;
            }
            $id = isset($font['id']) && is_string($font['id']) && $font['id'] !== ''
                ? sanitize_key($font['id'])
                : ($source === 'google' ? 'gf_' : 'lf_') . sanitize_key($family);
            $rawWeight = isset($font['weight']) && is_scalar($font['weight']) ? trim((string) $font['weight']) : '400';
            $weight = preg_match('/^\d{3}(\s+\d{3})?$/', $rawWeight) ? $rawWeight : '400';
            $rawStyle = isset($font['style']) && is_string($font['style']) ? strtolower(trim($font['style'])) : 'normal';
            $style = in_array($rawStyle, ['normal', 'italic', 'oblique'], true) ? $rawStyle : 'normal';
            $src = $source === 'local' && isset($font['src']) && is_string($font['src']) ? esc_url_raw($font['src']) : '';
            if ($source === 'local' && $src === '') {
                continue;
            }
            $rawFormat = isset($font['format']) && is_string($font['format']) ? strtolower(trim($font['format'])) : '';
            $format = $source === 'google' ? 'google' : $this->normalizeFormat($rawFormat, $src);

            $entry = [
                'id' => $id,
                'family' => $family,
                'weight' => $weight,
                'style' => $style,
                'src' => $src,
                'format' => $format,
                'source' => $source,
            ];
            if ($source === 'google' && isset($font['weights']) && is_array($font['weights'])) {
                $cleanWeights = [];
                foreach ($font['weights'] as $w) {
                    $wStr = is_scalar($w) ? trim((string) $w) : '';
                    if (preg_match('/^\d{3}$/', $wStr) && !in_array($wStr, $cleanWeights, true)) {
                        $cleanWeights[] = $wStr;
                    }
                }
                if ($cleanWeights !== []) {
                    sort($cleanWeights, SORT_NUMERIC);
                    $entry['weights'] = $cleanWeights;
                }
            }
            $normalized[] = $entry;
        }

        return update_option(self::OPTION_NAME, $normalized, false);
    }

    private function normalizeFormat(string $rawFormat, string $src): string
    {
        $clean = preg_replace('/[^a-z0-9]/', '', strtolower($rawFormat)) ?? '';
        if ($clean === '' && $src !== '') {
            $clean = strtolower((string) pathinfo((string) parse_url($src, PHP_URL_PATH), PATHINFO_EXTENSION));
        }

        return match ($clean) {
            'woff2' => 'woff2',
            'woff' => 'woff',
            'ttf', 'truetype' => 'truetype',
            'otf', 'opentype' => 'opentype',
            default => $clean !== '' ? $clean : 'woff2',
        };
    }

    public function compileFontFaceCss(): string
    {
        $chunks = [];
        foreach ($this->getAll() as $font) {
            if (($font['source'] ?? 'local') === 'google') {
                continue;
            }
            if (empty($font['family']) || empty($font['src'])) {
                continue;
            }
            $rawFamily = is_string($font['family']) ? trim($font['family']) : '';
            $family = preg_replace('/[^a-zA-Z0-9\s\-_]/', '', $rawFamily) ?? '';
            $src = is_string($font['src']) ? esc_url_raw($font['src']) : '';
            if ($family === '' || $src === '') {
                continue;
            }
            $rawFormat = !empty($font['format']) && is_string($font['format']) ? $font['format'] : '';
            $format = $this->normalizeFormat($rawFormat, $src);
            $rawWeight = !empty($font['weight']) && is_scalar($font['weight']) ? trim((string) $font['weight']) : '400';
            $weight = preg_match('/^\d{3}(\s+\d{3})?$/', $rawWeight) ? $rawWeight : '400';
            $rawStyle = !empty($font['style']) && is_string($font['style']) ? strtolower(trim($font['style'])) : 'normal';
            $style = in_array($rawStyle, ['normal', 'italic', 'oblique'], true) ? $rawStyle : 'normal';
            $chunks[] = sprintf(
                "@font-face {\n  font-family: '%s';\n  src: url('%s') format('%s');\n  font-weight: %s;\n  font-style: %s;\n  font-display: swap;\n}",
                $family,
                str_replace(["'", '"', '\\', "\r", "\n"], '', $src),
                $format,
                $weight,
                $style
            );
        }

        return implode("\n\n", $chunks);
    }

    /**
     * Build a single deduplicated Google Fonts CSS2 URL for all fonts with `source = 'google'`.
     */
    public function compileGoogleFontsUrl(): string
    {
        /** @var array<string, array<string, bool>> $families */
        $families = [];

        foreach ($this->getAll() as $font) {
            if (($font['source'] ?? 'local') !== 'google') {
                continue;
            }
            $family = isset($font['family']) && is_string($font['family']) ? trim($font['family']) : '';
            if ($family === '' || !preg_match('/^[a-zA-Z0-9\s\-_]+$/', $family)) {
                continue;
            }

            if (!isset($families[$family])) {
                $families[$family] = [];
            }

            $weights = isset($font['weights']) && is_array($font['weights']) && $font['weights'] !== []
                ? $font['weights']
                : [isset($font['weight']) && is_scalar($font['weight']) ? (string) $font['weight'] : '400'];

            foreach ($weights as $w) {
                $wStr = is_scalar($w) ? trim((string) $w) : '';
                if (preg_match('/^\d{3}$/', $wStr)) {
                    $families[$family][$wStr] = true;
                }
            }

            if ($families[$family] === []) {
                $families[$family]['400'] = true;
            }
        }

        if ($families === []) {
            return '';
        }

        $parts = [];
        foreach ($families as $family => $weightMap) {
            $encoded = str_replace('%20', '+', rawurlencode($family));
            $sortedWeights = array_keys($weightMap);
            sort($sortedWeights, SORT_NUMERIC);
            $parts[] = 'family=' . $encoded . ':wght@' . implode(';', $sortedWeights);
        }

        return 'https://fonts.googleapis.com/css2?' . implode('&', $parts) . '&display=swap';
    }

    /**
     * Collect unique self-hosted font URLs suitable for `<link rel="preload" as="font">`.
     *
     * @return list<array{href: string, type: string}>
     */
    public function compilePreloadLinks(): array
    {
        $seen = [];
        $links = [];
        $mimeMap = [
            'woff2' => 'font/woff2',
            'woff' => 'font/woff',
            'ttf' => 'font/ttf',
            'truetype' => 'font/ttf',
            'otf' => 'font/otf',
            'opentype' => 'font/otf',
        ];

        foreach ($this->getAll() as $font) {
            if (($font['source'] ?? 'local') === 'google') {
                continue;
            }
            $src = isset($font['src']) && is_string($font['src']) ? esc_url_raw($font['src']) : '';
            if ($src === '' || isset($seen[$src])) {
                continue;
            }
            $seen[$src] = true;
            $rawFormat = isset($font['format']) && is_string($font['format']) ? $font['format'] : '';
            $format = $this->normalizeFormat($rawFormat, $src);
            if (!isset($mimeMap[$format])) {
                continue;
            }
            $links[] = [
                'href' => $src,
                'type' => $mimeMap[$format],
            ];
        }

        return $links;
    }
}
