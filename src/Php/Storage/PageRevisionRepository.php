<?php
declare(strict_types=1);

namespace Ragnamox\Storage;


if (!defined('ABSPATH')) {
    exit;
}
final class PageRevisionRepository
{
    public const META_KEY = '_ragnamox_revisions';
    private const MAX_REVISIONS = 20;

    /**
     * @return list<array<string, mixed>>
     */
    public function getForPost(int $postId): array
    {
        if ($postId <= 0) {
            return [];
        }
        $raw = get_post_meta($postId, self::META_KEY, true);
        return is_array($raw) ? array_values($raw) : [];
    }

    /**
     * @param list<array<string, mixed>> $elements
     * @param list<array<string, mixed>> $timelines
     * @return array<string, mixed>
     */
    public function createSnapshot(int $postId, array $elements, array $timelines = [], string $note = ''): array
    {
        $revisions = $this->getForPost($postId);
        $user = function_exists('wp_get_current_user') ? wp_get_current_user() : null;
        $snapshot = [
            'id' => 'rev_' . bin2hex(random_bytes(4)),
            'createdAt' => gmdate('c'),
            'author' => $user && isset($user->display_name) ? (string) $user->display_name : 'System',
            'note' => $note !== '' ? sanitize_text_field($note) : 'Manual snapshot',
            'elementCount' => count($elements),
            'elements' => $elements,
            'timelines' => $timelines,
        ];

        array_unshift($revisions, $snapshot);
        $revisions = array_slice($revisions, 0, self::MAX_REVISIONS);
        update_post_meta($postId, self::META_KEY, wp_slash($revisions));

        return $snapshot;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function find(int $postId, string $revisionId): ?array
    {
        foreach ($this->getForPost($postId) as $rev) {
            if (($rev['id'] ?? '') === $revisionId) {
                return $rev;
            }
        }
        return null;
    }
}
