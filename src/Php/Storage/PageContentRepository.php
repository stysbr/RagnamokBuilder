<?php
declare(strict_types=1);

namespace Ragnamok\Storage;


if (!defined('ABSPATH')) {
    exit;
}
final class PageContentRepository
{
    public const META_KEY = '_ragnamok_page_content';

    /**
     * @return list<array<string, mixed>>
     */
    public function getElements(int $postId): array
    {
        $raw = get_post_meta($postId, self::META_KEY, true);
        if (is_string($raw) && $raw !== '') {
            $decoded = json_decode($raw, true);
            return is_array($decoded) ? array_values($decoded) : [];
        }

        return is_array($raw) ? array_values($raw) : [];
    }

    /**
     * @param list<array<string, mixed>> $elements
     */
    public function saveElements(int $postId, array $elements): bool
    {
        $encoded = wp_json_encode(array_values($elements));
        if (!is_string($encoded)) {
            return false;
        }

        $existing = get_post_meta($postId, self::META_KEY, true);
        if (is_string($existing) && $existing === $encoded) {
            return true;
        }

        return update_post_meta($postId, self::META_KEY, wp_slash($encoded)) !== false;
    }
}
