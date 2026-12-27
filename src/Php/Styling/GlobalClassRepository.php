<?php
declare(strict_types=1);

namespace Ragnamok\Styling;


if (!defined('ABSPATH')) {
    exit;
}
final class GlobalClassRepository
{
    public const OPTION_NAME = 'ragnamok_global_classes';

    /**
     * @return list<array{id: string, name: string, settings: array<string, mixed>, category: string, locked: bool}>
     */
    public function getAll(): array
    {
        $stored = get_option(self::OPTION_NAME, []);
        return is_array($stored) ? array_values($stored) : [];
    }

    /**
     * @param list<array<string, mixed>> $classes
     */
    public function save(array $classes): bool
    {
        $sanitized = [];
        foreach ($classes as $cls) {
            if (!is_array($cls)) {
                continue;
            }
            $rawName = isset($cls['name']) && is_string($cls['name']) ? $cls['name'] : '';
            $slug = sanitize_html_class(ltrim(trim($rawName), '.'));
            if ($slug === '') {
                continue;
            }
            $cls['name'] = $slug;
            $cls['id'] = isset($cls['id']) && is_string($cls['id']) && $cls['id'] !== '' ? sanitize_key($cls['id']) : 'cls_' . $slug;
            $cls['settings'] = isset($cls['settings']) && is_array($cls['settings']) ? $cls['settings'] : [];
            $cls['category'] = isset($cls['category']) && is_string($cls['category']) ? sanitize_key($cls['category']) : 'general';
            $cls['locked'] = !empty($cls['locked']);
            $sanitized[] = $cls;
        }
        return update_option(self::OPTION_NAME, $sanitized, false);
    }

    /**
     * @param array<string, mixed> $settings
     * @return array<string, mixed>
     */
    public function upsert(string $name, array $settings, string $category = 'general', bool $locked = false): array
    {
        $slug = sanitize_html_class(ltrim(trim($name), '.'));
        $classes = $this->getAll();
        $found = false;

        foreach ($classes as $idx => $cls) {
            if ($cls['name'] === $slug || $cls['id'] === $slug) {
                $classes[$idx]['settings'] = array_merge($cls['settings'], $settings);
                $classes[$idx]['category'] = $category;
                $classes[$idx]['locked'] = $locked;
                $found = true;
                break;
            }
        }

        if (!$found) {
            $classes[] = [
                'id' => 'cls_' . $slug,
                'name' => $slug,
                'settings' => $settings,
                'category' => $category,
                'locked' => $locked,
            ];
        }

        $this->save($classes);
        return ['saved' => true, 'classes' => $classes];
    }
}
