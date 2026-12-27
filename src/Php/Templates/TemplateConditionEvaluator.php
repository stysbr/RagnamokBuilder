<?php
declare(strict_types=1);

namespace Ragnamok\Templates;


if (!defined('ABSPATH')) {
    exit;
}
final class TemplateConditionEvaluator
{
    /**
     * Evaluate whether a template matches the current WordPress query context.
     *
     * @param list<array<string, mixed>> $conditions
     */
    public function matches(array $conditions): bool
    {
        return $this->evaluateRules($conditions, fn(array $rule): bool => $this->evaluateRule($rule));
    }

    /**
     * Evaluate whether a template matches a specific post context (e.g. during REST saves where WP query flags are false).
     *
     * @param list<array<string, mixed>> $conditions
     */
    public function matchesForPost(array $conditions, int $postId, int $frontPageId): bool
    {
        $postType = $postId > 0 && function_exists('get_post_type') ? (string) get_post_type($postId) : 'page';
        return $this->evaluateRules($conditions, static function (array $rule) use ($postId, $frontPageId, $postType): bool {
            $main = isset($rule['main']) && is_string($rule['main']) ? $rule['main'] : '';
            $ruleType = isset($rule['post_type']) && is_string($rule['post_type']) && $rule['post_type'] !== ''
                ? $rule['post_type']
                : '';

            return match ($main) {
                'entire_site' => true,
                'front_page' => $postId > 0 && $postId === $frontPageId,
                'singular' => $postId > 0 && ($ruleType === '' || $ruleType === $postType),
                'individual' => isset($rule['post_id']) && $postId > 0 && (int) $rule['post_id'] === $postId,
                'woocommerce' => $postType === 'product',
                default => false,
            };
        });
    }

    /**
     * @param array<int|string, mixed> $conditions
     * @param callable(array<string, mixed>): bool $ruleMatcher
     */
    private function evaluateRules(array $conditions, callable $ruleMatcher): bool
    {
        $rules = self::extractRules($conditions);
        if ($rules === []) {
            return false;
        }

        $included = false;
        foreach ($rules as $rule) {
            if (!is_array($rule)) {
                continue;
            }
            $mode = ($rule['mode'] ?? 'include') === 'exclude' ? 'exclude' : 'include';
            $hit = $ruleMatcher($rule);

            if ($mode === 'exclude' && $hit) {
                return false;
            }
            if ($mode === 'include' && $hit) {
                $included = true;
            }
        }

        return $included;
    }

    /**
     * Decode stored template conditions meta (JSON string or PHP array).
     *
     * @return array<int|string, mixed>
     */
    public static function decodeConditions(mixed $raw): array
    {
        if (is_string($raw)) {
            $decoded = json_decode($raw, true);
            return is_array($decoded) ? $decoded : [];
        }
        return is_array($raw) ? $raw : [];
    }

    /**
     * Extract normalized rule list from either:
     * - list of rule objects: `[{ mode, main, post_type?, post_id? }]`
     * - object wrapper: `{ rules: [...], scope?: '...' }`
     * - legacy object: `{ scope: 'entire_site' | 'front_page' | 'all_posts' | ... }`
     *
     * @return list<array<string, mixed>>
     */
    public static function extractRules(mixed $raw): array
    {
        $decoded = self::decodeConditions($raw);
        if ($decoded === []) {
            return [];
        }

        if (isset($decoded['rules']) && is_array($decoded['rules'])) {
            return array_values(array_filter($decoded['rules'], 'is_array'));
        }

        if (array_is_list($decoded)) {
            return array_values(array_filter($decoded, 'is_array'));
        }

        if (isset($decoded['scope']) && is_string($decoded['scope']) && $decoded['scope'] !== '') {
            $mapped = self::mapScopeToRule($decoded['scope']);
            return $mapped !== null ? [$mapped] : [];
        }

        if (isset($decoded['main']) && is_string($decoded['main']) && $decoded['main'] !== '') {
            return [$decoded];
        }

        return [];
    }

    /**
     * @return array<string, mixed>|null
     */
    public static function mapScopeToRule(string $scope): ?array
    {
        if (str_starts_with($scope, 'singular:')) {
            $pt = sanitize_key(substr($scope, strlen('singular:')));
            return $pt !== '' ? ['mode' => 'include', 'main' => 'singular', 'post_type' => $pt] : null;
        }
        if (str_starts_with($scope, 'archive:')) {
            $pt = sanitize_key(substr($scope, strlen('archive:')));
            return $pt !== '' ? ['mode' => 'include', 'main' => 'archive', 'post_type' => $pt] : null;
        }

        return match ($scope) {
            'entire_site' => ['mode' => 'include', 'main' => 'entire_site'],
            'front_page' => ['mode' => 'include', 'main' => 'front_page'],
            'all_posts' => ['mode' => 'include', 'main' => 'singular', 'post_type' => 'post'],
            'all_pages' => ['mode' => 'include', 'main' => 'singular', 'post_type' => 'page'],
            'archive' => ['mode' => 'include', 'main' => 'archive'],
            'search' => ['mode' => 'include', 'main' => 'search'],
            '404' => ['mode' => 'include', 'main' => '404'],
            'woocommerce' => ['mode' => 'include', 'main' => 'woocommerce'],
            'products' => ['mode' => 'include', 'main' => 'singular', 'post_type' => 'product'],
            'shop' => ['mode' => 'include', 'main' => 'shop'],
            default => null,
        };
    }

    /**
     * @param array<string, mixed> $rule
     */
    private function evaluateRule(array $rule): bool
    {
        $main = isset($rule['main']) && is_string($rule['main']) ? $rule['main'] : '';
        $postType = isset($rule['post_type']) && is_string($rule['post_type']) && $rule['post_type'] !== ''
            ? $rule['post_type']
            : '';

        return match ($main) {
            'entire_site' => true,
            'front_page' => function_exists('is_front_page') && is_front_page(),
            'singular' => function_exists('is_singular') && is_singular($postType),
            'archive' => $postType !== ''
                ? ($postType === 'post'
                    ? (function_exists('is_home') && is_home())
                    : (function_exists('is_post_type_archive') && is_post_type_archive($postType)))
                : (function_exists('is_archive') && is_archive()),
            'search' => function_exists('is_search') && is_search(),
            '404' => function_exists('is_404') && is_404(),
            'shop' => function_exists('is_shop') && is_shop(),
            'woocommerce' => $this->isWooContext(),
            'individual' => isset($rule['post_id'])
                && function_exists('is_singular')
                && is_singular()
                && (int) get_queried_object_id() === (int) $rule['post_id'],
            default => false,
        };
    }

    private function isWooContext(): bool
    {
        if (function_exists('is_woocommerce') && is_woocommerce()) {
            return true;
        }
        return (function_exists('is_cart') && is_cart())
            || (function_exists('is_checkout') && is_checkout())
            || (function_exists('is_account_page') && is_account_page());
    }
}
