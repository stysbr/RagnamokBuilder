<?php
declare(strict_types=1);

namespace Ragnamox\Core;


if (!defined('ABSPATH')) {
    exit;
}
final class SystemInfoService
{
    /**
     * @return array<string, mixed>
     */
    public function collect(): array
    {
        global $wp_version;

        return [
            'theme_name' => 'Ragnamox Builder',
            'theme_version' => defined('RAGNAMOX_VERSION') ? RAGNAMOX_VERSION : '0.1.0',
            'php_version' => PHP_VERSION,
            'wordpress_version' => is_string($wp_version) ? $wp_version : 'unknown',
            'woocommerce_active' => class_exists('WooCommerce'),
            'memory_limit' => (string) ini_get('memory_limit'),
            'debug_mode' => defined('WP_DEBUG') && WP_DEBUG,
            'external_license_calls' => false,
        ];
    }
}
