<?php
declare(strict_types=1);

namespace Ragnamox\Templates;


if (!defined('ABSPATH')) {
    exit;
}
final class TemplateResolver
{
    public function __construct(
        private readonly TemplateConditionEvaluator $evaluator,
    ) {
    }

    public function resolveActiveTemplateId(string $templateType): int
    {
        $ids = $this->resolveActiveTemplateIds($templateType, 1);
        return $ids[0] ?? 0;
    }

    /**
     * @return list<int>
     */
    public function resolveActiveTemplateIds(string $templateType, int $limit = -1): array
    {
        return $this->matchTemplates($templateType, fn(array $rules): bool => $this->evaluator->matches($rules), $limit);
    }

    public function resolveTemplateIdForPost(string $templateType, int $postId, int $frontPageId): int
    {
        $ids = $this->resolveTemplateIdsForPost($templateType, $postId, $frontPageId, 1);
        return $ids[0] ?? 0;
    }

    /**
     * @return list<int>
     */
    public function resolveTemplateIdsForPost(string $templateType, int $postId, int $frontPageId, int $limit = -1): array
    {
        return $this->matchTemplates(
            $templateType,
            fn(array $rules): bool => $this->evaluator->matchesForPost($rules, $postId, $frontPageId),
            $limit,
        );
    }

    /**
     * @param callable(list<array<string, mixed>>): bool $matcher
     * @return list<int>
     */
    private function matchTemplates(string $templateType, callable $matcher, int $limit): array
    {
        $posts = get_posts([
            'post_type' => TemplatePostType::POST_TYPE,
            'post_status' => 'publish',
            'posts_per_page' => -1,
            'no_found_rows' => true,
            'meta_key' => TemplatePostType::META_TYPE,
            'meta_value' => sanitize_key($templateType),
            'orderby' => 'menu_order date',
            'order' => 'ASC',
        ]);

        /** @var list<array{id: int, score: int, order: int}> $matched */
        $matched = [];
        $order = 0;
        foreach ($posts as $templatePost) {
            $raw = get_post_meta($templatePost->ID, TemplatePostType::META_CONDITIONS, true);
            $rules = TemplateConditionEvaluator::extractRules($raw);
            if ($rules === []) {
                continue;
            }
            if ($matcher($rules)) {
                $matched[] = [
                    'id' => (int) $templatePost->ID,
                    'score' => $this->scoreSpecificity($rules),
                    'order' => $order++,
                ];
            }
        }

        usort($matched, static function (array $a, array $b): int {
            if ($a['score'] !== $b['score']) {
                return $b['score'] <=> $a['score'];
            }
            return $a['order'] <=> $b['order'];
        });

        $ids = array_map(static fn(array $item): int => $item['id'], $matched);
        return $limit > 0 ? array_slice($ids, 0, $limit) : $ids;
    }

    /**
     * Rank more specific include rules ahead of broad fallbacks (e.g. singular:{cpt} over entire_site).
     *
     * @param list<array<string, mixed>> $rules
     */
    private function scoreSpecificity(array $rules): int
    {
        $max = 0;
        foreach ($rules as $rule) {
            if (!is_array($rule) || ($rule['mode'] ?? 'include') === 'exclude') {
                continue;
            }
            $main = isset($rule['main']) && is_string($rule['main']) ? $rule['main'] : '';
            $hasPostType = isset($rule['post_type']) && is_string($rule['post_type']) && $rule['post_type'] !== '';
            $score = match ($main) {
                'individual' => 100,
                'front_page', '404', 'search', 'shop' => 80,
                'singular', 'archive' => $hasPostType ? 70 : 40,
                'woocommerce' => 50,
                'entire_site' => 10,
                default => 0,
            };
            if ($score > $max) {
                $max = $score;
            }
        }
        return $max;
    }
}
