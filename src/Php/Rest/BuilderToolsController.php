<?php
declare(strict_types=1);

namespace Ragnamox\Rest;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Converters\HtmlToRagnamoxConverter;
use Ragnamox\Core\CapabilityManager;
use Ragnamox\Motion\TimelineRepository;
use Ragnamox\Storage\PageContentRepository;
use Ragnamox\Storage\PageRevisionRepository;
use Ragnamox\Storage\SaveCoordinator;
use Ragnamox\Styling\CssVariableManager;
use Ragnamox\Styling\GlobalClassRepository;
use Ragnamox\Styling\ThemeStyleEngine;
use Ragnamox\Templates\TemplateConditionEvaluator;
use Ragnamox\Templates\TemplatePostType;
use WP_REST_Request;
use WP_REST_Response;

final class BuilderToolsController extends BaseController
{
    public function __construct(
        private readonly PageContentRepository $contentRepo,
        private readonly PageRevisionRepository $revisionRepo,
        private readonly SaveCoordinator $saveCoordinator,
        private readonly TimelineRepository $timelineRepo,
        private readonly GlobalClassRepository $globalClasses,
        private readonly CssVariableManager $variables,
    ) {
    }

    public function registerRoutes(): void
    {
        $canUse = fn(): bool => CapabilityManager::currentUserCan(CapabilityManager::CAP_USE_BUILDER);
        $canMutate = fn(): bool => CapabilityManager::canMutateStructure(CapabilityManager::CAP_USE_BUILDER);

        register_rest_route(self::NAMESPACE, '/pages/(?P<id>\d+)/revisions', [
            ['methods' => 'GET', 'callback' => [$this, 'listRevisions'], 'permission_callback' => $canUse],
            ['methods' => 'POST', 'callback' => [$this, 'createRevision'], 'permission_callback' => $canMutate],
        ]);
        register_rest_route(self::NAMESPACE, '/pages/(?P<id>\d+)/revisions/restore', [
            ['methods' => 'POST', 'callback' => [$this, 'restoreRevision'], 'permission_callback' => $canMutate],
        ]);
        register_rest_route(self::NAMESPACE, '/templates', [
            ['methods' => 'GET', 'callback' => [$this, 'listTemplates'], 'permission_callback' => $canUse],
            ['methods' => 'POST', 'callback' => [$this, 'upsertTemplate'], 'permission_callback' => $canMutate],
        ]);
        register_rest_route(self::NAMESPACE, '/templates/(?P<id>\d+)', [
            ['methods' => 'DELETE', 'callback' => [$this, 'deleteTemplate'], 'permission_callback' => $canMutate],
        ]);
        register_rest_route(self::NAMESPACE, '/convert/html', [
            ['methods' => 'POST', 'callback' => [$this, 'convertHtml'], 'permission_callback' => $canMutate],
        ]);
        register_rest_route(self::NAMESPACE, '/styles/audit', [
            ['methods' => 'GET', 'callback' => [$this, 'auditStyles'], 'permission_callback' => $canUse],
        ]);
        register_rest_route(self::NAMESPACE, '/post-types', [
            ['methods' => 'GET', 'callback' => [$this, 'listPostTypes'], 'permission_callback' => $canUse],
        ]);
    }

    public function listPostTypes(): WP_REST_Response
    {
        return $this->ok(self::collectCptSchema());
    }

    /**
     * Collect all public post types, attached public taxonomies, and discovered custom field keys.
     *
     * @return array{postTypes: list<array<string, mixed>>, customFields: list<array{key: string, label: string, source: string}>}
     */
    public static function collectCptSchema(): array
    {
        $postTypes = [];
        $objects = function_exists('get_post_types') ? get_post_types(['public' => true], 'objects') : [];
        foreach ($objects as $obj) {
            if (!is_object($obj) || empty($obj->name) || $obj->name === 'attachment') {
                continue;
            }
            $taxList = [];
            if (function_exists('get_object_taxonomies')) {
                foreach (get_object_taxonomies((string) $obj->name, 'objects') as $tax) {
                    if (!is_object($tax) || empty($tax->public) || empty($tax->name)) {
                        continue;
                    }
                    $taxList[] = [
                        'name' => (string) $tax->name,
                        'label' => isset($tax->label) && is_string($tax->label) ? $tax->label : (string) $tax->name,
                    ];
                }
            }
            $postTypes[] = [
                'name' => (string) $obj->name,
                'label' => isset($obj->label) && is_string($obj->label) ? $obj->label : (string) $obj->name,
                'hasArchive' => !empty($obj->has_archive),
                'taxonomies' => $taxList,
            ];
        }

        $customFields = [];
        $seen = [];

        if (function_exists('acf_get_field_groups') && function_exists('acf_get_fields')) {
            foreach (acf_get_field_groups() as $group) {
                $fields = is_array($group) ? acf_get_fields($group) : [];
                if (!is_array($fields)) {
                    continue;
                }
                foreach ($fields as $f) {
                    $name = is_array($f) && isset($f['name']) && is_string($f['name']) ? $f['name'] : '';
                    if ($name === '' || isset($seen[$name]) || str_starts_with($name, '_')) {
                        continue;
                    }
                    $seen[$name] = true;
                    $customFields[] = [
                        'key' => $name,
                        'label' => isset($f['label']) && is_string($f['label']) && $f['label'] !== '' ? $f['label'] : $name,
                        'source' => 'acf',
                    ];
                }
            }
        }

        global $wpdb;
        if (isset($wpdb) && is_object($wpdb) && !empty($wpdb->postmeta)) {
            $sql = $wpdb->prepare(
                "SELECT DISTINCT meta_key FROM {$wpdb->postmeta} WHERE meta_key NOT LIKE %s ORDER BY meta_key ASC LIMIT 80",
                $wpdb->esc_like('_') . '%'
            );
            $keys = $wpdb->get_col($sql);
            if (is_array($keys)) {
                foreach ($keys as $k) {
                    if (!is_string($k) || $k === '' || isset($seen[$k])) {
                        continue;
                    }
                    $seen[$k] = true;
                    $customFields[] = [
                        'key' => $k,
                        'label' => $k,
                        'source' => 'meta',
                    ];
                }
            }
        }

        return ['postTypes' => $postTypes, 'customFields' => $customFields];
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function listRevisions(WP_REST_Request $request): WP_REST_Response
    {
        $postId = absint((string) $request->get_param('id'));
        if ($postId > 0 && !current_user_can('edit_post', $postId)) {
            return $this->ok(['message' => 'Forbidden.'], 403);
        }
        $summary = array_map(static fn(array $r): array => [
            'id' => $r['id'] ?? '',
            'createdAt' => $r['createdAt'] ?? '',
            'author' => $r['author'] ?? 'System',
            'note' => $r['note'] ?? '',
            'elementCount' => $r['elementCount'] ?? 0,
        ], $this->revisionRepo->getForPost($postId));

        return $this->ok(['revisions' => $summary]);
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function createRevision(WP_REST_Request $request): WP_REST_Response
    {
        $postId = absint((string) $request->get_param('id'));
        if ($postId <= 0 || !current_user_can('edit_post', $postId)) {
            return $this->ok(['message' => 'Forbidden.'], 403);
        }
        $body = $this->jsonBody($request);
        $note = isset($body['note']) && is_string($body['note']) ? $body['note'] : 'Manual snapshot';
        $elements = $this->contentRepo->getElements($postId);
        $timelines = $this->timelineRepo->getForPost($postId);
        $snap = $this->revisionRepo->createSnapshot($postId, $elements, $timelines, $note);

        return $this->ok(['saved' => true, 'revision' => [
            'id' => $snap['id'],
            'createdAt' => $snap['createdAt'],
            'author' => $snap['author'],
            'note' => $snap['note'],
            'elementCount' => $snap['elementCount'],
        ]]);
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function restoreRevision(WP_REST_Request $request): WP_REST_Response
    {
        $postId = absint((string) $request->get_param('id'));
        if ($postId <= 0 || !current_user_can('edit_post', $postId)) {
            return $this->ok(['message' => 'Forbidden.'], 403);
        }
        $body = $this->jsonBody($request);
        $revId = isset($body['revisionId']) && is_string($body['revisionId']) ? $body['revisionId'] : '';
        $found = $this->revisionRepo->find($postId, $revId);
        if ($found === null) {
            return $this->ok(['restored' => false, 'message' => 'Revision not found.'], 404);
        }

        $elements = isset($found['elements']) && is_array($found['elements']) ? array_values($found['elements']) : [];
        $timelines = isset($found['timelines']) && is_array($found['timelines']) ? array_values($found['timelines']) : [];
        $result = $this->saveCoordinator->savePageElements($postId, $elements);
        $this->timelineRepo->saveForPost($postId, $timelines);

        return $this->ok(['restored' => $result['saved'], 'elements' => $result['elements'], 'timelines' => $timelines]);
    }

    public function listTemplates(): WP_REST_Response
    {
        $posts = get_posts([
            'post_type' => TemplatePostType::POST_TYPE,
            'post_status' => ['publish', 'draft'],
            'posts_per_page' => -1,
            'no_found_rows' => true,
        ]);

        $items = [];
        foreach ($posts as $post) {
            $id = (int) $post->ID;
            if (!current_user_can('edit_post', $id)) {
                continue;
            }
            $type = (string) get_post_meta($id, TemplatePostType::META_TYPE, true);
            $rawConds = get_post_meta($id, TemplatePostType::META_CONDITIONS, true);
            $conds = TemplateConditionEvaluator::decodeConditions($rawConds);
            $items[] = [
                'id' => $id,
                'title' => get_the_title($id),
                'status' => $post->post_status,
                'type' => $type !== '' ? $type : 'section',
                'conditions' => $conds,
                'editUrl' => add_query_arg(['ragnamox' => 'run', 'post_id' => $id], home_url('/')),
            ];
        }

        return $this->ok(['templates' => $items]);
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function upsertTemplate(WP_REST_Request $request): WP_REST_Response
    {
        $body = $this->jsonBody($request);
        $id = isset($body['id']) ? absint($body['id']) : 0;
        $title = isset($body['title']) && is_string($body['title']) ? sanitize_text_field($body['title']) : 'New Template';
        $type = isset($body['type']) && is_string($body['type']) ? sanitize_key($body['type']) : 'section';
        $conditions = isset($body['conditions']) && is_array($body['conditions']) ? $body['conditions'] : [];

        $postData = [
            'post_title' => $title !== '' ? $title : 'New Template',
            'post_type' => TemplatePostType::POST_TYPE,
            'post_status' => 'publish',
        ];
        if ($id > 0) {
            if (get_post_type($id) !== TemplatePostType::POST_TYPE || !current_user_can('edit_post', $id)) {
                return $this->ok(['saved' => false, 'message' => 'Forbidden.'], 403);
            }
            $existingStatus = get_post_status($id);
            $postData['ID'] = $id;
            $postData['post_status'] = is_string($existingStatus) && $existingStatus !== '' ? $existingStatus : 'draft';
            $savedId = wp_update_post($postData, true);
        } else {
            $ptObj = get_post_type_object(TemplatePostType::POST_TYPE);
            $createCap = is_object($ptObj) && isset($ptObj->cap->create_posts) && is_string($ptObj->cap->create_posts)
                ? $ptObj->cap->create_posts
                : 'edit_pages';
            if (!current_user_can($createCap) || !current_user_can('edit_pages')) {
                return $this->ok(['saved' => false, 'message' => 'Forbidden.'], 403);
            }
            if (!current_user_can('publish_pages')) {
                $postData['post_status'] = 'draft';
            }
            $savedId = wp_insert_post($postData, true);
        }

        if (is_wp_error($savedId) || !is_int($savedId)) {
            return $this->ok(['saved' => false, 'message' => 'Failed to save template.'], 500);
        }

        update_post_meta($savedId, TemplatePostType::META_TYPE, $type);
        update_post_meta($savedId, TemplatePostType::META_CONDITIONS, wp_slash(wp_json_encode($conditions)));
        do_action('ragnamox_global_styles_updated');

        $savedStatus = get_post_status($savedId);
        return $this->ok([
            'saved' => true,
            'template' => [
                'id' => $savedId,
                'title' => get_the_title($savedId),
                'status' => is_string($savedStatus) ? $savedStatus : 'draft',
                'type' => $type,
                'conditions' => $conditions,
                'editUrl' => add_query_arg(['ragnamox' => 'run', 'post_id' => $savedId], home_url('/')),
            ],
        ]);
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function deleteTemplate(WP_REST_Request $request): WP_REST_Response
    {
        $id = absint((string) $request->get_param('id'));
        if ($id <= 0 || get_post_type($id) !== TemplatePostType::POST_TYPE || !current_user_can('delete_post', $id)) {
            return $this->ok(['deleted' => false], 404);
        }
        $deleted = wp_delete_post($id, true) !== false;
        do_action('ragnamox_global_styles_updated');
        return $this->ok(['deleted' => $deleted, 'id' => $id]);
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function convertHtml(WP_REST_Request $request): WP_REST_Response
    {
        $body = $this->jsonBody($request);
        $html = isset($body['html']) && is_string($body['html']) ? $body['html'] : '';
        $css = isset($body['css']) && is_string($body['css']) ? $body['css'] : '';
        $label = isset($body['label']) && is_string($body['label']) ? sanitize_text_field($body['label']) : 'Imported Block';
        $mode = isset($body['mode']) && $body['mode'] === 'parse' ? 'parse' : 'raw';

        if (trim($html) === '') {
            return $this->ok(['elements' => [], 'message' => 'HTML is empty.'], 422);
        }

        $converter = new HtmlToRagnamoxConverter();
        $elements = $mode === 'parse'
            ? $converter->convertToEditableTree($html, $label)
            : $converter->convert($html, $css, $label);

        return $this->ok(['elements' => $elements]);
    }

    public function auditStyles(): WP_REST_Response
    {
        $publicTypes = function_exists('get_post_types')
            ? array_values(get_post_types(['public' => true], 'names'))
            : ['page', 'post'];
        $postTypes = array_values(array_unique(array_merge($publicTypes, [TemplatePostType::POST_TYPE])));

        $posts = get_posts([
            'post_type' => $postTypes,
            'post_status' => ['publish', 'draft', 'private'],
            'posts_per_page' => -1,
            'fields' => 'ids',
            'no_found_rows' => true,
        ]);

        if ($posts !== [] && function_exists('update_meta_cache')) {
            update_meta_cache('post', array_map('intval', $posts));
        }

        $corpus = '';
        foreach ($posts as $pid) {
            $meta = get_post_meta((int) $pid, PageContentRepository::META_KEY, true);
            if ($meta) {
                $corpus .= ' ' . wp_json_encode($meta);
            }
        }
        $components = get_option('ragnamox_components', []);
        if (is_array($components)) {
            $corpus .= ' ' . wp_json_encode($components);
        }
        $themeStylesJson = (string) wp_json_encode(get_option(ThemeStyleEngine::OPTION_NAME, []));
        $classJson = (string) wp_json_encode($this->globalClasses->getAll());

        $classCorpus = $corpus . ' ' . $themeStylesJson;
        $unusedClasses = [];
        foreach ($this->globalClasses->getAll() as $cls) {
            $name = isset($cls['name']) && is_string($cls['name']) ? $cls['name'] : '';
            $pattern = '/(?<![a-zA-Z0-9_-])' . preg_quote($name, '/') . '(?![a-zA-Z0-9_-])/';
            if ($name !== '' && !preg_match($pattern, $classCorpus)) {
                $unusedClasses[] = $name;
            }
        }

        $varCorpus = $corpus . ' ' . $classJson . ' ' . $themeStylesJson;
        $unusedVars = [];
        foreach ($this->variables->getAll() as $v) {
            $name = isset($v['name']) && is_string($v['name']) ? $v['name'] : '';
            $pattern = '/(?<![a-zA-Z0-9_-])' . preg_quote($name, '/') . '(?![a-zA-Z0-9_-])/';
            if ($name !== '' && !preg_match($pattern, $varCorpus)) {
                $unusedVars[] = $name;
            }
        }

        return $this->ok([
            'unusedClasses' => $unusedClasses,
            'unusedVariables' => $unusedVars,
            'pagesScanned' => count($posts),
        ]);
    }
}
