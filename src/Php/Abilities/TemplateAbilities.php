<?php
declare(strict_types=1);

namespace Ragnamox\Abilities;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Storage\SaveCoordinator;
use Ragnamox\Templates\TemplateConditionEvaluator;
use Ragnamox\Templates\TemplatePostType;

final class TemplateAbilities
{
    public function __construct(
        private readonly SaveCoordinator $saveCoordinator,
    ) {
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function listTemplates(?string $type = null): array
    {
        $args = [
            'post_type' => TemplatePostType::POST_TYPE,
            'post_status' => ['publish', 'draft'],
            'posts_per_page' => 100,
        ];

        if ($type !== null && $type !== '') {
            $args['meta_key'] = TemplatePostType::META_TYPE;
            $args['meta_value'] = sanitize_key($type);
        }

        $items = [];
        foreach (get_posts($args) as $post) {
            $items[] = [
                'id' => (int) $post->ID,
                'title' => $post->post_title,
                'status' => $post->post_status,
                'template_type' => (string) get_post_meta($post->ID, TemplatePostType::META_TYPE, true),
                'conditions' => TemplateConditionEvaluator::decodeConditions(get_post_meta($post->ID, TemplatePostType::META_CONDITIONS, true)),
            ];
        }

        return $items;
    }

    /**
     * @param list<array<string, mixed>> $elements
     * @param list<array<string, mixed>> $conditions
     * @return array<string, mixed>
     */
    public function upsertTemplate(string $title, string $templateType, array $elements = [], array $conditions = [], int $postId = 0): array
    {
        $postData = [
            'post_title' => sanitize_text_field($title),
            'post_type' => TemplatePostType::POST_TYPE,
            'post_status' => 'publish',
        ];
        if ($postId > 0) {
            if (get_post_type($postId) !== TemplatePostType::POST_TYPE) {
                return ['saved' => false, 'error' => 'Target post ID is not a Ragnamox template.'];
            }
            $existingStatus = get_post_status($postId);
            $postData['ID'] = $postId;
            $postData['post_status'] = is_string($existingStatus) && $existingStatus !== '' ? $existingStatus : 'draft';
        }

        $savedId = wp_insert_post($postData, true);
        if (is_wp_error($savedId)) {
            return ['saved' => false, 'error' => $savedId->get_error_message()];
        }

        update_post_meta((int) $savedId, TemplatePostType::META_TYPE, sanitize_key($templateType));
        update_post_meta((int) $savedId, TemplatePostType::META_CONDITIONS, wp_slash(wp_json_encode($conditions)));

        if ($elements !== []) {
            $saveResult = $this->saveCoordinator->savePageElements((int) $savedId, $elements);
            if (!$saveResult['saved']) {
                return [
                    'saved' => false,
                    'template_id' => (int) $savedId,
                    'template_type' => sanitize_key($templateType),
                    'errors' => $saveResult['errors'],
                ];
            }
        }

        do_action('ragnamox_global_styles_updated');

        return ['saved' => true, 'template_id' => (int) $savedId, 'template_type' => sanitize_key($templateType)];
    }
}
