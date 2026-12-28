<?php
declare(strict_types=1);

namespace Ragnamox\Styling;


if (!defined('ABSPATH')) {
    exit;
}
final class CssVariableManager
{
    public const OPTION_NAME = 'ragnamox_css_variables';

    /**
     * @return list<array{id: string, name: string, value: string, category: string}>
     */
    public function getAll(): array
    {
        $stored = get_option(self::OPTION_NAME, []);
        return is_array($stored) ? array_values($stored) : [];
    }

    /**
     * @param list<array<string, mixed>> $variables
     */
    public function save(array $variables): bool
    {
        $clean = [];
        foreach ($variables as $item) {
            if (!is_array($item)) {
                continue;
            }
            $name = isset($item['name']) && is_string($item['name']) ? trim($item['name']) : '';
            if ($name === '') {
                continue;
            }
            $normalizedName = str_starts_with($name, '--') ? $name : '--' . $name;
            $clean[] = [
                'id' => isset($item['id']) && is_string($item['id']) && $item['id'] !== '' ? sanitize_key($item['id']) : sanitize_key(ltrim($normalizedName, '-')),
                'name' => preg_replace('/[^a-zA-Z0-9_-]/', '-', $normalizedName) ?? $normalizedName,
                'value' => isset($item['value']) && is_string($item['value']) ? CssRuleBuilder::sanitizeCssValue($item['value']) : '',
                'category' => isset($item['category']) && is_string($item['category']) ? sanitize_key($item['category']) : 'general',
            ];
        }

        return update_option(self::OPTION_NAME, $clean, false);
    }

    /**
     * @return array<string, mixed>
     */
    public function upsert(string $name, string $value, string $category = 'general'): array
    {
        $normalized = str_starts_with($name, '--') ? $name : '--' . $name;
        $vars = $this->getAll();
        $found = false;

        foreach ($vars as $idx => $var) {
            if ($var['name'] === $normalized) {
                $vars[$idx]['value'] = $value;
                $vars[$idx]['category'] = $category;
                $found = true;
                break;
            }
        }

        if (!$found) {
            $vars[] = [
                'id' => sanitize_key(ltrim($normalized, '-')),
                'name' => $normalized,
                'value' => $value,
                'category' => $category,
            ];
        }

        $this->save($vars);
        return ['saved' => true, 'variables' => $vars];
    }

    public function compileRootCss(): string
    {
        $vars = $this->getAll();
        if ($vars === []) {
            return '';
        }

        $lines = [];
        foreach ($vars as $var) {
            $safeName = preg_replace('/[^a-zA-Z0-9_-]/', '-', (string) ($var['name'] ?? '')) ?? '';
            $safeValue = CssRuleBuilder::sanitizeCssValue((string) ($var['value'] ?? ''));
            if ($safeName !== '' && $safeValue !== '') {
                $lines[] = sprintf('  %s: %s;', $safeName, $safeValue);
            }
        }

        return $lines === [] ? '' : ":root {\n" . implode("\n", $lines) . "\n}";
    }
}
