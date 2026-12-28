<?php
declare(strict_types=1);

namespace Ragnamox\DynamicData;


if (!defined('ABSPATH')) {
    exit;
}
final class DynamicDataParser
{
    /**
     * @var array<string, callable(string, array<int|string, string>): string>
     */
    private array $providers = [];

    /**
     * @param callable(string, array<int|string, string>): string $resolver
     */
    public function registerProvider(string $prefix, callable $resolver): void
    {
        $this->providers[$prefix] = $resolver;
    }

    public function parse(string $content, ?int $postId = null): string
    {
        return $this->parseInternal($content, $postId, true);
    }

    /**
     * Resolve dynamic tags as plain text (decoded entities, stripped HTML) for <title> and meta attributes.
     */
    public function parsePlain(string $content, ?int $postId = null): string
    {
        return $this->parseInternal($content, $postId, false);
    }

    private function parseInternal(string $content, ?int $postId, bool $escapeHtml): string
    {
        if (!str_contains($content, '{')) {
            return $content;
        }

        return preg_replace_callback(
            '/\{([a-zA-Z0-9_]+)(?::([^}]+))?\}/',
            function (array $matches) use ($postId, $escapeHtml): string {
                $tag = $matches[1];
                $rawArgs = $matches[2] ?? '';
                $parts = $rawArgs !== '' ? explode(':', $rawArgs) : [];
                $args = [];
                foreach ($parts as $i => $part) {
                    $args[(string) $i] = trim($part);
                }

                if (isset($this->providers[$tag])) {
                    $resolved = ($this->providers[$tag])($rawArgs, $args);
                    return $escapeHtml ? $resolved : $this->toPlainText($resolved);
                }

                return $this->resolveCoreTag($tag, $args, $matches[0], $postId, $escapeHtml);
            },
            $content
        ) ?? $content;
    }

    /**
     * @param array<int|string, string> $args
     */
    private function resolveCoreTag(string $tag, array $args, string $original, ?int $postId, bool $escapeHtml): string
    {
        $targetId = $postId !== null && $postId > 0 ? $postId : (int) get_the_ID();

        if ($tag === 'post_meta') {
            $metaKey = $args['0'] ?? '';
            if ($metaKey === '' || str_starts_with($metaKey, '_') || $targetId <= 0) {
                return '';
            }
            $raw = get_post_meta($targetId, $metaKey, true);
            $text = $this->stringifyMeta($raw);
            return $escapeHtml ? esc_html($text) : $this->toPlainText($text);
        }

        if ($tag === 'post_title') {
            $title = $targetId > 0 ? (string) get_the_title($targetId) : '';
            return $escapeHtml ? esc_html($title) : $this->toPlainText($title);
        }

        if ($tag === 'post_excerpt') {
            $excerpt = $this->resolveExcerpt($targetId);
            return $escapeHtml ? wp_kses_post($excerpt) : $this->toPlainText($excerpt);
        }

        return match ($tag) {
            'post_url' => $targetId > 0 ? esc_url((string) get_permalink($targetId)) : '',
            'post_id' => $targetId > 0 ? (string) $targetId : '',
            'site_title' => $escapeHtml ? esc_html((string) get_bloginfo('name')) : $this->toPlainText((string) get_bloginfo('name')),
            'site_url' => esc_url(home_url('/')),
            'current_year' => gmdate('Y'),
            default => $original,
        };
    }

    private function resolveExcerpt(int $postId): string
    {
        if ($postId <= 0) {
            return '';
        }
        if (function_exists('has_excerpt') && has_excerpt($postId)) {
            return (string) get_the_excerpt($postId);
        }
        if (function_exists('get_post_field')) {
            $raw = (string) get_post_field('post_content', $postId);
            if (trim($raw) !== '') {
                $clean = function_exists('excerpt_remove_blocks') ? excerpt_remove_blocks($raw) : $raw;
                return wp_trim_words(wp_strip_all_tags(strip_shortcodes($clean)), 30);
            }
        }
        return '';
    }

    private function stringifyMeta(mixed $raw): string
    {
        if (is_array($raw)) {
            $parts = [];
            foreach ($raw as $item) {
                if (is_scalar($item)) {
                    $str = trim((string) $item);
                    if ($str !== '') {
                        $parts[] = $str;
                    }
                }
            }
            return implode(', ', $parts);
        }
        return is_scalar($raw) ? (string) $raw : '';
    }

    private function toPlainText(string $value): string
    {
        $stripped = function_exists('wp_strip_all_tags') ? wp_strip_all_tags($value) : strip_tags($value);
        $decoded = html_entity_decode($stripped, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        return trim(preg_replace('/\s+/u', ' ', $decoded) ?? $decoded);
    }
}
