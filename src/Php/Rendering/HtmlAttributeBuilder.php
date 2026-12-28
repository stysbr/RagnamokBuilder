<?php
declare(strict_types=1);

namespace Ragnamox\Rendering;


if (!defined('ABSPATH')) {
    exit;
}
final class HtmlAttributeBuilder
{
    /**
     * @param array<string, mixed> $attributes
     */
    public static function build(array $attributes): string
    {
        $parts = [];

        foreach ($attributes as $name => $value) {
            if (!is_string($name) || !preg_match('/^[a-zA-Z_:][a-zA-Z0-9_.:-]*$/', $name)) {
                continue;
            }
            if ($value === false || $value === null) {
                continue;
            }
            if ($value === true) {
                $parts[] = $name;
                continue;
            }
            if (is_scalar($value)) {
                $parts[] = sprintf('%s="%s"', $name, esc_attr((string) $value));
            }
        }

        return $parts === [] ? '' : ' ' . implode(' ', $parts);
    }

    /** @var list<string> */
    private const RESERVED_ATTRS = ['id', 'class', 'data-rgmx-id', 'data-rgmx-interactions', 'srcdoc'];

    /** @var list<string> */
    private const URL_ATTRS = ['href', 'src', 'action', 'formaction', 'xlink:href', 'poster', 'data', 'background', 'cite', 'longdesc'];

    private static function isDangerousUrl(string $rawUrl): bool
    {
        $decoded = html_entity_decode($rawUrl, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        // Strip ASCII control characters and whitespace so obfuscated schemes like "java\tscript:" are caught.
        $compact = preg_replace('/[\x00-\x20\x7f]+/', '', $decoded) ?? $decoded;
        return preg_match('/^(javascript|vbscript|data):/i', $compact) === 1;
    }

    /**
     * Extract allowed custom HTML attributes from element settings (`_attributes`).
     *
     * @param array<string, mixed> $settings
     * @return array<string, string>
     */
    public static function extractCustomAttributes(array $settings): array
    {
        $result = [];
        if (isset($settings['_attributes']) && is_array($settings['_attributes'])) {
            foreach ($settings['_attributes'] as $item) {
                if (!is_array($item)) {
                    continue;
                }
                $name = isset($item['name']) && is_string($item['name']) ? trim($item['name']) : '';
                $value = isset($item['value']) && is_scalar($item['value']) ? (string) $item['value'] : '';
                $lower = strtolower($name);
                if ($name === '' || str_starts_with($lower, 'on') || in_array($lower, self::RESERVED_ATTRS, true)) {
                    continue;
                }
                if (in_array($lower, self::URL_ATTRS, true) && self::isDangerousUrl($value)) {
                    continue;
                }
                if ($lower === 'srcset') {
                    $hasDangerous = false;
                    foreach (explode(',', $value) as $candidate) {
                        $trimmedCandidate = trim($candidate);
                        if ($trimmedCandidate !== '' && self::isDangerousUrl($trimmedCandidate)) {
                            $hasDangerous = true;
                            break;
                        }
                    }
                    if ($hasDangerous) {
                        continue;
                    }
                }
                if (preg_match('/^[a-zA-Z_:][a-zA-Z0-9_.:-]*$/', $name)) {
                    $result[$name] = $value;
                }
            }
        }

        if (isset($settings['_interactions']) && is_array($settings['_interactions']) && $settings['_interactions'] !== []) {
            $safeRules = [];
            foreach ($settings['_interactions'] as $rule) {
                if (!is_array($rule) || empty($rule['trigger']) || empty($rule['action'])) {
                    continue;
                }
                $safeRules[] = [
                    'trigger' => (string) $rule['trigger'],
                    'action' => (string) $rule['action'],
                    'target' => isset($rule['target']) && is_string($rule['target']) ? $rule['target'] : 'self',
                    'value' => isset($rule['value']) && is_scalar($rule['value']) ? (string) $rule['value'] : '',
                ];
            }
            if ($safeRules !== []) {
                $result['data-rgmx-interactions'] = (string) wp_json_encode($safeRules);
            }
        }

        return $result;
    }
}
