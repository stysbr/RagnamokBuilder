<?php
declare(strict_types=1);

namespace Ragnamox\Storage;


if (!defined('ABSPATH')) {
    exit;
}

final class ContentOnlyGuard
{
    /**
     * Allowlisted content keys per element type when Client Mode is enabled in Settings.
     *
     * @var array<string, list<string>>
     */
    private const ALLOWED_FIELDS = [
        'heading' => ['text'],
        'text' => ['text'],
        'button' => ['text', 'href', 'url', 'target'],
        'text-link' => ['text', 'href', 'url', 'target'],
        'rich-text' => ['content'],
        'image' => ['src', 'alt'],
        'site-logo' => ['src', 'text'],
        'image-gallery' => ['images'],
        'video' => ['src'],
        'icon-box' => ['title', 'text'],
        'list' => ['items'],
        'component' => ['props'],
    ];

    /**
     * Enforce content-only edits by preserving DB structure, styling keys, and locked elements.
     *
     * @param list<array<string, mixed>> $existingElements
     * @param list<array<string, mixed>> $incomingElements
     * @param list<array<string, mixed>> $components
     * @return list<array<string, mixed>>
     */
    public function apply(array $existingElements, array $incomingElements, array $components = []): array
    {
        $incomingById = [];
        foreach ($incomingElements as $item) {
            if (is_array($item) && isset($item['id']) && is_string($item['id']) && $item['id'] !== '') {
                $incomingById[$item['id']] = $item;
            }
        }

        $componentPropKeys = $this->indexComponentPropKeys($components);
        $result = [];

        foreach ($existingElements as $base) {
            if (!is_array($base) || !isset($base['id']) || !is_string($base['id'])) {
                continue;
            }
            $id = $base['id'];
            $baseSettings = isset($base['settings']) && is_array($base['settings']) ? $base['settings'] : [];
            if (!empty($baseSettings['_clientLocked'])) {
                $result[] = $base;
                continue;
            }

            $incoming = $incomingById[$id] ?? null;
            if ($incoming === null || !isset($incoming['settings']) || !is_array($incoming['settings'])) {
                $result[] = $base;
                continue;
            }

            $inSettings = $incoming['settings'];
            $merged = $baseSettings;
            $type = (string) ($base['name'] ?? '');
            $allowed = self::ALLOWED_FIELDS[$type] ?? [];

            foreach ($allowed as $key) {
                if (!array_key_exists($key, $inSettings)) {
                    continue;
                }
                if ($type === 'component' && $key === 'props') {
                    $merged['props'] = $this->mergeComponentProps($baseSettings, $inSettings['props'], $componentPropKeys);
                    continue;
                }
                $merged[$key] = $this->sanitizeValue($key, $inSettings[$key]);
            }

            // Allow updating container/section background image URL only if one already exists.
            if (
                in_array($type, ['section', 'container', 'div'], true)
                && !empty($baseSettings['_backgroundImage'])
                && isset($inSettings['_backgroundImage'])
                && is_string($inSettings['_backgroundImage'])
            ) {
                $merged['_backgroundImage'] = $this->sanitizeUrl($inSettings['_backgroundImage']);
            }

            $base['settings'] = $merged;
            $result[] = $base;
        }

        return $result;
    }

    /**
     * @param list<array<string, mixed>> $components
     * @return array<string, list<string>>
     */
    private function indexComponentPropKeys(array $components): array
    {
        $map = [];
        foreach ($components as $comp) {
            if (!is_array($comp) || !isset($comp['id']) || !is_string($comp['id'])) {
                continue;
            }
            $keys = [];
            if (!empty($comp['properties']) && is_array($comp['properties'])) {
                foreach ($comp['properties'] as $prop) {
                    if (is_array($prop) && isset($prop['key']) && is_string($prop['key']) && $prop['key'] !== '') {
                        $keys[] = $prop['key'];
                    }
                }
            }
            $map[$comp['id']] = $keys;
        }
        return $map;
    }

    /**
     * @param array<string, mixed> $baseSettings
     * @param array<string, list<string>> $componentPropKeys
     * @return array<string, mixed>
     */
    private function mergeComponentProps(array $baseSettings, mixed $incomingProps, array $componentPropKeys): array
    {
        $baseProps = isset($baseSettings['props']) && is_array($baseSettings['props']) ? $baseSettings['props'] : [];
        if (!is_array($incomingProps)) {
            return $baseProps;
        }
        $componentId = (string) ($baseSettings['component_id'] ?? $baseSettings['componentId'] ?? '');
        $allowedKeys = $componentPropKeys[$componentId] ?? [];
        if ($allowedKeys === []) {
            return $baseProps;
        }

        foreach ($allowedKeys as $propKey) {
            if (array_key_exists($propKey, $incomingProps) && is_scalar($incomingProps[$propKey])) {
                $val = (string) $incomingProps[$propKey];
                $lowerKey = strtolower($propKey);
                $baseProps[$propKey] = str_contains($lowerKey, 'url') || str_contains($lowerKey, 'link') || str_contains($lowerKey, 'href') || str_contains($lowerKey, 'image') || str_contains($lowerKey, 'src')
                    ? $this->sanitizeUrl($val)
                    : $this->sanitizeText($val);
            }
        }
        return $baseProps;
    }

    private function sanitizeValue(string $key, mixed $value): mixed
    {
        if (!is_scalar($value)) {
            return '';
        }
        $str = (string) $value;
        if ($key === 'content') {
            return function_exists('wp_kses_post') ? wp_kses_post($str) : strip_tags($str);
        }
        if ($key === 'href' || $key === 'url' || $key === 'src') {
            return $this->sanitizeUrl($str);
        }
        if ($key === 'target') {
            return $str === '_blank' ? '_blank' : '';
        }
        if ($key === 'images' || $key === 'items') {
            return function_exists('sanitize_textarea_field') ? sanitize_textarea_field($str) : trim($str);
        }
        return $this->sanitizeText($str);
    }

    private function sanitizeUrl(string $url): string
    {
        $trimmed = trim($url);
        if ($trimmed === '') {
            return '';
        }
        return function_exists('esc_url_raw') ? esc_url_raw($trimmed) : $trimmed;
    }

    private function sanitizeText(string $text): string
    {
        return function_exists('sanitize_textarea_field') ? sanitize_textarea_field($text) : $text;
    }
}
