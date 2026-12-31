<?php
declare(strict_types=1);

if (!defined('ABSPATH')) {
    define('ABSPATH', __DIR__ . '/');
}
if (!defined('WPINC')) {
    define('WPINC', 'wp-includes');
}
if (!defined('RAGNAMOX_VERSION')) {
    define('RAGNAMOX_VERSION', '0.2.2');
}
if (!defined('RAGNAMOX_THEME_DIR')) {
    define('RAGNAMOX_THEME_DIR', __DIR__);
}
if (!defined('RAGNAMOX_THEME_URI')) {
    define('RAGNAMOX_THEME_URI', 'https://example.test/wp-content/themes/ragnamox-builder');
}

if (!class_exists('WP_CLI')) {
    class WP_CLI
    {
        /**
         * @param callable|object|string $callable
         * @param array<string, mixed> $args
         */
        public static function add_command(string $name, mixed $callable, array $args = []): bool
        {
            return true;
        }

        public static function success(string $message): void
        {
        }

        public static function error(string $message, bool $exit = true): void
        {
        }

        public static function log(string $message): void
        {
        }
    }
}

if (!function_exists('woocommerce_template_single_add_to_cart')) {
    function woocommerce_template_single_add_to_cart(): void
    {
    }
}

if (!function_exists('woocommerce_show_product_images')) {
    function woocommerce_show_product_images(): void
    {
    }
}

if (!function_exists('woocommerce_template_single_price')) {
    function woocommerce_template_single_price(): void
    {
    }
}
