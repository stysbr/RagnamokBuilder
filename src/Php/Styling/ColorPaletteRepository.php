<?php
declare(strict_types=1);

namespace Ragnamok\Styling;


if (!defined('ABSPATH')) {
    exit;
}
final class ColorPaletteRepository
{
    public const OPTION_NAME = 'ragnamok_color_palettes';

    /**
     * @return list<array{id: string, name: string, colors: list<array{id: string, name: string, raw: string}>}>
     */
    public function getAll(): array
    {
        $stored = get_option(self::OPTION_NAME, []);
        if (is_array($stored) && $stored !== []) {
            return array_values($stored);
        }

        return self::defaults();
    }

    /**
     * @param list<array<string, mixed>> $palettes
     */
    public function save(array $palettes): bool
    {
        return update_option(self::OPTION_NAME, array_values($palettes), false);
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
