<?php
declare(strict_types=1);

namespace Ragnamox\Styling;


if (!defined('ABSPATH')) {
    exit;
}
final class ColorPaletteRepository
{
    public const OPTION_NAME = 'ragnamox_color_palettes';

    /**
     * @return list<array{id: string, name: string, colors: list<array{id: string, name: string, raw: string}>}>
     */
    public function getAll(): array
    {
        $stored = get_option(self::OPTION_NAME, []);
        if (is_array($stored) && $stored !== []) {
            return $this->normalize($stored);
        }

        return self::defaults();
    }

    /**
     * @param list<array<string, mixed>> $palettes
     */
    public function save(array $palettes): bool
    {
        return update_option(self::OPTION_NAME, $this->normalize($palettes), false);
    }

    /**
     * Normalize stored palettes so every swatch exposes a string `raw` field (accepting legacy `value` keys).
     *
     * @param array<int|string, mixed> $palettes
     * @return list<array{id: string, name: string, colors: list<array{id: string, name: string, raw: string}>}>
     */
    private function normalize(array $palettes): array
    {
        $out = [];
        foreach ($palettes as $palette) {
            if (!is_array($palette)) {
                continue;
            }
            $colors = [];
            $rawColors = isset($palette['colors']) && is_array($palette['colors']) ? $palette['colors'] : [];
            foreach ($rawColors as $swatch) {
                if (!is_array($swatch)) {
                    continue;
                }
                $raw = isset($swatch['raw']) && is_string($swatch['raw'])
                    ? $swatch['raw']
                    : (isset($swatch['value']) && is_string($swatch['value']) ? $swatch['value'] : '');
                $colors[] = [
                    'id' => isset($swatch['id']) && is_string($swatch['id']) ? $swatch['id'] : '',
                    'name' => isset($swatch['name']) && is_string($swatch['name']) ? $swatch['name'] : '',
                    'raw' => $raw,
                ];
            }
            $out[] = [
                'id' => isset($palette['id']) && is_string($palette['id']) ? $palette['id'] : 'default',
                'name' => isset($palette['name']) && is_string($palette['name']) ? $palette['name'] : 'Palette',
                'colors' => $colors,
            ];
        }
        return $out !== [] ? $out : self::defaults();
    }

    /**
     * @return list<array{id: string, name: string, colors: list<array{id: string, name: string, raw: string}>}>
     */
    public static function defaults(): array
    {
        return [
            [
                'id' => 'default',
                'name' => 'Default Palette',
                'colors' => [
                    ['id' => 'primary', 'name' => 'Primary', 'raw' => '#2563eb'],
                    ['id' => 'secondary', 'name' => 'Secondary', 'raw' => '#0f172a'],
                    ['id' => 'surface', 'name' => 'Surface', 'raw' => '#f8fafc'],
                    ['id' => 'text', 'name' => 'Text', 'raw' => '#18181b'],
                    ['id' => 'muted', 'name' => 'Muted', 'raw' => '#64748b'],
                ],
            ],
        ];
    }
}
