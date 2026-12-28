<?php
declare(strict_types=1);

namespace Ragnamox\Components;


if (!defined('ABSPATH')) {
    exit;
}
final class ComponentPropertyResolver
{
    /**
     * Resolve `{{prop:key}}` placeholders inside component element settings.
     *
     * @param array<string, mixed> $settings
     * @param array<string, mixed> $propertyValues
     * @param list<array<string, mixed>> $propertyDefs
     * @return array<string, mixed>
     */
    public function resolve(array $settings, array $propertyValues, array $propertyDefs = []): array
    {
        $defaults = [];
        foreach ($propertyDefs as $def) {
            if (!is_array($def) || empty($def['key']) || !is_string($def['key'])) {
                continue;
            }
            if (isset($def['defaultValue']) && is_scalar($def['defaultValue'])) {
                $defaults[$def['key']] = (string) $def['defaultValue'];
            }
        }

        return $this->resolveRecursive($settings, $propertyValues, $defaults);
    }

    /**
     * @param array<string, mixed> $settings
     * @param array<string, mixed> $propertyValues
     * @param array<string, string> $defaults
     * @return array<string, mixed>
     */
    private function resolveRecursive(array $settings, array $propertyValues, array $defaults): array
    {
        foreach ($settings as $key => $value) {
            if ($key === 'php' || $key === 'php_signature' || $key === 'execute_php') {
                continue;
            }
            if (is_string($value) && str_contains($value, '{{prop:')) {
                $settings[$key] = preg_replace_callback(
                    '/\{\{prop:([a-zA-Z0-9_-]+)\}\}/',
                    static function (array $m) use ($propertyValues, $defaults): string {
                        $prop = $m[1];
                        if (isset($propertyValues[$prop]) && is_scalar($propertyValues[$prop]) && (string) $propertyValues[$prop] !== '') {
                            return (string) $propertyValues[$prop];
                        }
                        return $defaults[$prop] ?? '';
                    },
                    $value
                ) ?? $value;
            } elseif (is_array($value)) {
                $settings[$key] = $this->resolveRecursive($value, $propertyValues, $defaults);
            }
        }

        return $settings;
    }
}
