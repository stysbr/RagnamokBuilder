<?php
declare(strict_types=1);

namespace Ragnamok\Query;


if (!defined('ABSPATH')) {
    exit;
}
use WP_Query;

final class QueryLoopEngine
{
    /**
     * Execute a posts query loop from Ragnamok JSON query configuration.
     *
     * @param array<string, mixed> $config
     * @return list<int> Matched post IDs
     */
    public function queryPostIds(array $config): array
    {
        return $this->queryPostsWithMeta($config)['ids'];
    }

    /**
     * Execute a posts query loop returning matched post IDs plus pagination metadata.
     *
     * @param array<string, mixed> $config
     * @return array{ids: list<int>, max_num_pages: int, current_page: int}
     */
    public function queryPostsWithMeta(array $config): array
    {
        $currentPage = isset($config['paged']) && is_numeric($config['paged'])
            ? max(1, (int) $config['paged'])
            : (function_exists('get_query_var') ? max(1, (int) get_query_var('paged'), (int) get_query_var('page')) : 1);

        $paginate = !empty($config['paginate']);
        $args = [
            'post_type' => isset($config['post_type']) && is_string($config['post_type']) ? sanitize_key($config['post_type']) : 'post',
            'post_status' => 'publish',
            'posts_per_page' => isset($config['posts_per_page']) && is_numeric($config['posts_per_page'])
                ? max(1, min(100, (int) $config['posts_per_page']))
                : 10,
            'orderby' => isset($config['orderby']) && is_string($config['orderby']) ? sanitize_key($config['orderby']) : 'date',
            'order' => (isset($config['order']) && strtoupper((string) $config['order']) === 'ASC') ? 'ASC' : 'DESC',
            'fields' => 'ids',
            'no_found_rows' => !$paginate,
        ];

        if ($paginate || (isset($config['paged']) && is_numeric($config['paged']))) {
            $args['paged'] = $currentPage;
        }
        if (isset($config['offset']) && is_numeric($config['offset']) && (int) $config['offset'] > 0 && !$paginate) {
            $args['offset'] = (int) $config['offset'];
        }
        if (!empty($config['taxonomy']) && is_string($config['taxonomy']) && !empty($config['term']) && is_string($config['term'])) {
            $terms = array_values(array_filter(array_map('sanitize_title', explode(',', $config['term']))));
            if ($terms !== []) {
                $args['tax_query'] = [[
                    'taxonomy' => sanitize_key($config['taxonomy']),
                    'field' => 'slug',
                    'terms' => $terms,
                ]];
            }
        }
        if (!empty($config['meta_key']) && is_string($config['meta_key'])) {
            // Preserve case for camelCase meta keys while blocking unexpected characters and private _* keys.
            $metaKey = preg_replace('/[^a-zA-Z0-9_\-]/', '', trim($config['meta_key'])) ?? '';
            if ($metaKey !== '' && !str_starts_with($metaKey, '_')) {
                $args['meta_key'] = $metaKey;
                if (isset($config['meta_value']) && is_scalar($config['meta_value']) && (string) $config['meta_value'] !== '') {
                    $args['meta_value'] = sanitize_text_field((string) $config['meta_value']);
                }
            }
        }

        $query = new WP_Query($args);
        $ids = [];
        foreach ($query->posts as $id) {
            $ids[] = (int) $id;
        }

        return [
            'ids' => $ids,
            'max_num_pages' => max(1, (int) $query->max_num_pages),
            'current_page' => $currentPage,
        ];
    }
}
