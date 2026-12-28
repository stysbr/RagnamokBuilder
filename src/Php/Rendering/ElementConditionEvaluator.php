<?php
declare(strict_types=1);

namespace Ragnamox\Rendering;


if (!defined('ABSPATH')) {
    exit;
}
final class ElementConditionEvaluator
{
    /**
     * Evaluate element display conditions (`_conditions`).
     *
     * @param array<string, mixed> $settings
     */
    public function shouldRender(array $settings): bool
    {
        if (!isset($settings['_conditions']) || !is_array($settings['_conditions'])) {
            return true;
        }

        $config = $settings['_conditions'];
        $rules = isset($config['rules']) && is_array($config['rules']) ? $config['rules'] : [];
        if ($rules === []) {
            return true;
        }

        $logic = isset($config['logic']) && $config['logic'] === 'or' ? 'or' : 'and';
        $matches = [];

        foreach ($rules as $rule) {
            if (!is_array($rule)) {
                continue;
            }
            $matches[] = $this->evaluateRule($rule);
        }

        if ($matches === []) {
            return true;
        }

        return $logic === 'or'
            ? in_array(true, $matches, true)
            : !in_array(false, $matches, true);
    }

    /**
     * @param array<string, mixed> $rule
     */
    private function evaluateRule(array $rule): bool
    {
        $type = isset($rule['type']) && is_string($rule['type']) ? $rule['type'] : '';
        $op = isset($rule['operator']) && is_string($rule['operator']) ? $rule['operator'] : 'is';
        $expected = isset($rule['value']) && is_scalar($rule['value']) ? trim((string) $rule['value']) : '';
        $key = isset($rule['key']) && is_string($rule['key']) ? trim($rule['key']) : '';

        $result = match ($type) {
            'user_logged_in' => function_exists('is_user_logged_in') && is_user_logged_in(),
            'user_role' => $this->checkUserRole($expected),
            'post_type' => function_exists('get_post_type') && get_post_type() === $expected,
            'is_home' => function_exists('is_front_page') && (is_front_page() || is_home()),
            'is_single' => function_exists('is_single') && is_single(),
            'is_page' => function_exists('is_page') && is_page(),
            'is_archive' => function_exists('is_archive') && is_archive(),
            'custom_field' => $this->checkCustomField($key, $expected),
            'woo_in_stock' => $this->checkWooInStock(),
            'woo_on_sale' => $this->checkWooOnSale(),
            default => true,
        };

        return $op === 'is_not' ? !$result : $result;
    }

    private function checkUserRole(string $role): bool
    {
        if ($role === '' || !function_exists('wp_get_current_user')) {
            return false;
        }
        $user = wp_get_current_user();
        return isset($user->roles) && is_array($user->roles) && in_array($role, $user->roles, true);
    }

    private function checkCustomField(string $key, string $expected): bool
    {
        if ($key === '' || str_starts_with($key, '_') || !function_exists('get_post_meta')) {
            return false;
        }
        $raw = get_post_meta((int) get_the_ID(), $key, true);
        if (is_array($raw)) {
            if ($expected === '') {
                return $raw !== [];
            }
            foreach ($raw as $item) {
                if (is_scalar($item) && (string) $item === $expected) {
                    return true;
                }
            }
            return false;
        }
        $actual = is_scalar($raw) ? (string) $raw : '';
        return $expected === '' ? $actual !== '' : $actual === $expected;
    }

    private function checkWooInStock(): bool
    {
        if (!function_exists('wc_get_product')) {
            return false;
        }
        $product = wc_get_product(get_the_ID());
        return $product && method_exists($product, 'is_in_stock') && (bool) $product->is_in_stock();
    }

    private function checkWooOnSale(): bool
    {
        if (!function_exists('wc_get_product')) {
            return false;
        }
        $product = wc_get_product(get_the_ID());
        return $product && method_exists($product, 'is_on_sale') && (bool) $product->is_on_sale();
    }
}
