<?php
declare(strict_types=1);

namespace Ragnamok\Rest;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Builder\BuilderBootstrap;
use Ragnamok\Core\CapabilityManager;
use Ragnamok\Templates\TemplatePostType;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

final class PageSwitcherController extends BaseController
{
    public function registerRoutes(): void
    {
        $canUse = fn(): bool => CapabilityManager::currentUserCan(CapabilityManager::CAP_USE_BUILDER);

        register_rest_route(self::NAMESPACE, '/pages', [
            [
                'methods' => WP_REST_Server::READABLE,
                'callback' => [$this, 'listPages'],
                'permission_callback' => $canUse,
            ],
            [
                'methods' => WP_REST_Server::CREATABLE,
                'callback' => [$this, 'createPage'],
                'permission_callback' => $canUse,
            ],
        ]);
    }

    /**
     * List editable pages, templates, posts, and public CPT items for the editor Page Switcher.
     *
     * @param WP_REST_Request<array<string, mixed>> $request
     */
    public function listPages(WP_REST_Request $request): WP_REST_Response
    {
        $search = isset($request['search']) && is_string($request['search']) ? trim($request['search']) : '';
        $publicTypes = function_exists('get_post_types')
            ? array_values(array_filter(get_post_types(['public' => true], 'names'), static fn(string $t): bool => $t !== 'attachment'))
            : ['page', 'post'];
        $scanTypes = array_values(array_unique(array_merge(['page', TemplatePostType::POST_TYPE, 'post'], $publicTypes)));

        $args = [
            'post_type' => $scanTypes,
            'post_status' => ['publish', 'draft', 'pending', 'private', 'future'],
            'posts_per_page' => 120,
            'no_found_rows' => true,
            'orderby' => 'modified',
            'order' => 'DESC',
        ];
        if ($search !== '') {
            $args['s'] = $search;
        }

        $posts = get_posts($args);
        $priority = [
            'page' => 0,
            TemplatePostType::POST_TYPE => 1,
            'post' => 2,
        ];

        $items = [];
        foreach ($posts as $post) {
            $id = (int) $post->ID;
            if (!current_user_can('edit_post', $id)) {
                continue;
            }
            $pt = (string) $post->post_type;
            $ptObj = get_post_type_object($pt);
            $ptLabel = $pt === TemplatePostType::POST_TYPE
                ? 'Template'
                : (is_object($ptObj) && isset($ptObj->labels->singular_name) && is_string($ptObj->labels->singular_name)
                    ? $ptObj->labels->singular_name
                    : $pt);
            $tplType = $pt === TemplatePostType::POST_TYPE
                ? (string) get_post_meta($id, TemplatePostType::META_TYPE, true)
                : '';

            $items[] = [
                'id' => $id,
                'title' => $post->post_title !== '' ? $post->post_title : '(Untitled)',
                'postType' => $pt,
                'postTypeLabel' => $ptLabel,
                'templateType' => $tplType,
                'status' => (string) $post->post_status,
                'editUrl' => esc_url_raw(BuilderBootstrap::builderUrl($id)),
                'viewUrl' => esc_url_raw((string) (get_permalink($id) ?: home_url('/'))),
                '_sort' => $priority[$pt] ?? 3,
            ];
        }

        usort($items, static fn(array $a, array $b): int => $a['_sort'] <=> $b['_sort']);
        foreach ($items as &$item) {
            unset($item['_sort']);
        }

        return $this->ok(['items' => $items]);
    }

    /**
     * Quick-create a draft page (or permitted post type) directly from the Page Switcher.
     *
     * @param WP_REST_Request<array<string, mixed>> $request
     */
    public function createPage(WP_REST_Request $request): WP_REST_Response
    {
        $body = $this->jsonBody($request);
        $title = isset($body['title']) && is_string($body['title']) ? sanitize_text_field(trim($body['title'])) : '';
        if ($title === '') {
            return $this->ok(['error' => 'Title is required.'], 422);
        }

        $postType = isset($body['postType']) && is_string($body['postType']) ? sanitize_key($body['postType']) : 'page';
        if ($postType === '') {
            $postType = 'page';
        }
        $ptObj = get_post_type_object($postType);
        if (!is_object($ptObj) || $postType === 'attachment' || (!$ptObj->public && $postType !== TemplatePostType::POST_TYPE)) {
            return $this->ok(['error' => 'Invalid post type.'], 422);
        }
        $createCap = isset($ptObj->cap->create_posts) && is_string($ptObj->cap->create_posts)
            ? $ptObj->cap->create_posts
            : 'edit_pages';
        if (!current_user_can($createCap)) {
            return $this->ok(['error' => 'Forbidden.'], 403);
        }

        $postId = wp_insert_post([
            'post_title' => $title,
            'post_type' => $postType,
            'post_status' => 'draft',
        ], true);

        if (is_wp_error($postId)) {
            return $this->ok(['error' => $postId->get_error_message()], 500);
        }

        if ($postType === TemplatePostType::POST_TYPE) {
            update_post_meta($postId, TemplatePostType::META_TYPE, 'section');
        }

        return $this->ok([
            'id' => (int) $postId,
            'title' => $title,
            'postType' => $postType,
            'status' => 'draft',
            'editUrl' => esc_url_raw(BuilderBootstrap::builderUrl((int) $postId)),
        ], 201);
    }
}
