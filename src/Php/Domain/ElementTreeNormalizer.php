<?php
declare(strict_types=1);

namespace Ragnamox\Domain;


if (!defined('ABSPATH')) {
    exit;
}
final class ElementTreeNormalizer
{
    /**
     * Normalize raw element arrays into a clean flat-tree with consistent parent/children links.
     *
     * @param list<array<string, mixed>> $rawElements
     * @return list<array<string, mixed>>
     */
    public function normalize(array $rawElements): array
    {
        /** @var array<string, array<string, mixed>> $byId */
        $byId = [];
        $order = [];

        foreach ($rawElements as $raw) {
            if (!is_array($raw)) {
                continue;
            }

            $id = isset($raw['id']) && is_string($raw['id']) && IdGenerator::isValid($raw['id'])
                ? $raw['id']
                : IdGenerator::elementId();

            $name = isset($raw['name']) && is_string($raw['name'])
                ? strtolower(trim($raw['name']))
                : 'div';

            $parent = isset($raw['parent']) && is_string($raw['parent']) && $raw['parent'] !== ''
                ? $raw['parent']
                : '0';

            $label = isset($raw['label']) && is_string($raw['label']) ? trim($raw['label']) : '';
            $settings = isset($raw['settings']) && is_array($raw['settings']) ? $raw['settings'] : [];
            unset($settings['_slotHtml'], $settings['_renderHtmlId']);

            $children = [];
            if (isset($raw['children']) && is_array($raw['children'])) {
                foreach ($raw['children'] as $childId) {
                    if (is_string($childId) && $childId !== '' && !in_array($childId, $children, true)) {
                        $children[] = $childId;
                    }
                }
            }

            if (!isset($byId[$id])) {
                $order[] = $id;
            }
            $byId[$id] = [
                'id' => $id,
                'name' => $name,
                'parent' => $parent,
                'children' => $children,
                'label' => $label,
                'settings' => $settings,
            ];
        }

        // Remove dangling child references & ensure parent links exist.
        foreach ($order as $id) {
            $node = $byId[$id];
            $validChildren = array_values(array_filter(
                $node['children'],
                static fn(string $childId): bool => isset($byId[$childId]) && $childId !== $id
            ));
            $byId[$id]['children'] = $validChildren;

            if ($node['parent'] !== '0' && !isset($byId[$node['parent']])) {
                $byId[$id]['parent'] = '0';
            }
        }

        // Ensure every child with a parent appears in its parent's children list.
        foreach ($order as $id) {
            $parentId = $byId[$id]['parent'];
            if ($parentId !== '0' && isset($byId[$parentId]) && !in_array($id, $byId[$parentId]['children'], true)) {
                $byId[$parentId]['children'][] = $id;
            }
        }

        $result = [];
        foreach ($order as $id) {
            $result[] = $byId[$id];
        }

        return $result;
    }
}
