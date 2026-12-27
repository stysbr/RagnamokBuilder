<?php
declare(strict_types=1);

namespace Ragnamok\Domain;


if (!defined('ABSPATH')) {
    exit;
}
final class ElementTreeValidator
{
    /**
     * @param list<array<string, mixed>> $elements
     * @param list<string> $allowedNames Empty list skips element name check.
     * @return list<string> Validation error messages (empty when valid).
     */
    public function validate(array $elements, array $allowedNames = []): array
    {
        $errors = [];
        $ids = [];

        foreach ($elements as $index => $element) {
            if (!is_array($element)) {
                $errors[] = sprintf('Element at index %d must be an object.', $index);
                continue;
            }

            $id = isset($element['id']) && is_string($element['id']) ? $element['id'] : '';
            if ($id === '' || !IdGenerator::isValid($id)) {
                $errors[] = sprintf('Element at index %d has an invalid id "%s".', $index, $id);
                continue;
            }

            if (isset($ids[$id])) {
                $errors[] = sprintf('Duplicate element id "%s".', $id);
                continue;
            }
            $ids[$id] = true;

            $name = isset($element['name']) && is_string($element['name']) ? $element['name'] : '';
            if ($name === '') {
                $errors[] = sprintf('Element "%s" is missing a name.', $id);
            } elseif ($allowedNames !== [] && !in_array($name, $allowedNames, true)) {
                $errors[] = sprintf('Element "%s" uses unknown type "%s".', $id, $name);
            }
        }

        foreach ($elements as $element) {
            if (!is_array($element) || !isset($element['id']) || !is_string($element['id'])) {
                continue;
            }
            $parent = isset($element['parent']) && is_string($element['parent']) ? $element['parent'] : '0';
            if ($parent !== '0' && !isset($ids[$parent])) {
                $errors[] = sprintf('Element "%s" references missing parent "%s".', $element['id'], $parent);
            }
            if ($parent === $element['id']) {
                $errors[] = sprintf('Element "%s" cannot be its own parent.', $element['id']);
            }
        }

        return $errors;
    }
}
