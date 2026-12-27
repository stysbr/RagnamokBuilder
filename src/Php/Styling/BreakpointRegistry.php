<?php
declare(strict_types=1);

namespace Ragnamok\Styling;


if (!defined('ABSPATH')) {
    exit;
}
final class BreakpointRegistry
{
    public const OPTION_NAME = 'ragnamok_breakpoints';

    /**
     * @return list<array{key: string, label: string, width: int, isBase: bool, icon: string}>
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
     * @param list<array{key: string, label: string, width: int, isBase?: bool, icon?: string}> $breakpoints
     */
    public function save(array $breakpoints): bool
    {
        $clean = [];
        foreach ($breakpoints as $bp) {
            if (!is_array($bp) || empty($bp['key']) || !is_string($bp['key'])) {
                continue;
            }
            $clean[] = [
                'key' => sanitize_key($bp['key']),
                'label' => isset($bp['label']) && is_string($bp['label']) ? sanitize_text_field($bp['label']) : $bp['key'],
                'width' => isset($bp['width']) && is_numeric($bp['width']) ? max(320, (int) $bp['width']) : 1280,
                'isBase' => !empty($bp['isBase']),
                'icon' => isset($bp['icon']) && is_string($bp['icon']) ? sanitize_key($bp['icon']) : 'desktop',
            ];
        }

        return update_option(self::OPTION_NAME, $clean, false);
    }

    /**
     * @return list<array{key: string, label: string, width: int, isBase: bool, icon: string}>
     */
    public static function defaults(): array
    {
        return [
            ['key' => 'desktop', 'label' => 'Desktop', 'width' => 1440, 'isBase' => true, 'icon' => 'desktop'],
            ['key' => 'tablet_portrait', 'label' => 'Tablet', 'width' => 991, 'isBase' => false, 'icon' => 'tablet'],
            ['key' => 'mobile_landscape', 'label' => 'Mobile Landscape', 'width' => 767, 'isBase' => false, 'icon' => 'mobile-landscape'],
            ['key' => 'mobile_portrait', 'label' => 'Mobile Portrait', 'width' => 478, 'isBase' => false, 'icon' => 'mobile'],
        ];
    }
}
