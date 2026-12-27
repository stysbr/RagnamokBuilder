<?php
declare(strict_types=1);

namespace Ragnamok\Storage;


if (!defined('ABSPATH')) {
    exit;
}
final class PageSettingsRepository
{
    public const META_KEY = '_ragnamok_page_settings';

    /**
     * @return array<string, mixed>
     */
    public function get(int $postId): array
    {
        $raw = get_post_meta($postId, self::META_KEY, true);
        if (is_string($raw) && $raw !== '') {
            $decoded = json_decode($raw, true);
            return is_array($decoded) ? $decoded : [];
        }

        return is_array($raw) ? $raw : [];
    }

    /**
     * @param array<string, mixed> $settings
     */
    public function save(int $postId, array $settings): bool
    {
        $encoded = wp_json_encode($settings);
        if (!is_string($encoded)) {
            return false;
        }

        return update_post_meta($postId, self::META_KEY, wp_slash($encoded)) !== false;
    }
}
