<?php
declare(strict_types=1);

namespace Ragnamok\Motion;


if (!defined('ABSPATH')) {
    exit;
}
final class TimelineRepository
{
    public const META_KEY = '_ragnamok_motion_timelines';

    /**
     * @return list<array<string, mixed>>
     */
    public function getForPost(int $postId): array
    {
        $raw = get_post_meta($postId, self::META_KEY, true);
        if (is_string($raw) && $raw !== '') {
            $decoded = json_decode($raw, true);
            return is_array($decoded) ? array_values($decoded) : [];
        }

        return is_array($raw) ? array_values($raw) : [];
    }

    /**
     * @param list<array<string, mixed>> $timelines
     */
    public function saveForPost(int $postId, array $timelines): bool
    {
        $encoded = wp_json_encode(array_values($timelines));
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
