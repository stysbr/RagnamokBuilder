<?php
declare(strict_types=1);

namespace Ragnamox\Components;


if (!defined('ABSPATH')) {
    exit;
}
final class ComponentRepository
{
    public const OPTION_NAME = 'ragnamox_components';

    /**
     * @return list<array<string, mixed>>
     */
    public function getAll(): array
    {
        $stored = get_option(self::OPTION_NAME, []);
        return is_array($stored) ? array_values($stored) : [];
    }

    /**
     * @return array<string, mixed>|null
     */
    public function find(string $id): ?array
    {
        foreach ($this->getAll() as $component) {
            if (($component['id'] ?? '') === $id) {
                return $component;
            }
        }
        return null;
    }

    /**
     * @param array<string, mixed> $component
     * @return array<string, mixed>
     */
    public function upsert(array $component): array
    {
        $id = isset($component['id']) && is_string($component['id']) && $component['id'] !== ''
            ? sanitize_key($component['id'])
            : 'cmp_' . bin2hex(random_bytes(3));
        $component['id'] = $id;

        $all = $this->getAll();
        $found = false;
        foreach ($all as $idx => $item) {
            if (($item['id'] ?? '') === $id) {
                $all[$idx] = $component;
                $found = true;
                break;
            }
        }
        if (!$found) {
            $all[] = $component;
        }

        update_option(self::OPTION_NAME, array_values($all), false);
        return ['saved' => true, 'component' => $component];
    }

    public function delete(string $id): bool
    {
        $filtered = array_values(array_filter(
            $this->getAll(),
            static fn(array $c): bool => ($c['id'] ?? '') !== $id
        ));
        return update_option(self::OPTION_NAME, $filtered, false);
    }
}
