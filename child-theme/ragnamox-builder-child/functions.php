<?php
declare(strict_types=1);

if (!defined('ABSPATH')) {
    exit;
}

define('RAGNAMOX_CHILD_VERSION', '1.0.0');

/**
 * Enqueue parent and child theme assets cleanly on the frontend.
 */
add_action('wp_enqueue_scripts', static function (): void {
    $parentStyle = get_template_directory() . '/style.css';
    $childStyle  = get_stylesheet_directory() . '/style.css';
    $customCss   = get_stylesheet_directory() . '/assets/css/custom.css';
    $customJs    = get_stylesheet_directory() . '/assets/js/custom.js';

    wp_enqueue_style(
        'ragnamox-parent-style',
        get_template_directory_uri() . '/style.css',
        [],
        file_exists($parentStyle) ? (string) filemtime($parentStyle) : RAGNAMOX_CHILD_VERSION
    );

    wp_enqueue_style(
        'ragnamox-child-style',
        get_stylesheet_uri(),
        ['ragnamox-parent-style'],
        file_exists($childStyle) ? (string) filemtime($childStyle) : RAGNAMOX_CHILD_VERSION
    );

    if (is_readable($customCss) && filesize($customCss) > 0) {
        wp_enqueue_style(
            'ragnamox-child-custom',
            get_stylesheet_directory_uri() . '/assets/css/custom.css',
            ['ragnamox-child-style'],
            (string) filemtime($customCss)
        );
    }

    if (is_readable($customJs) && filesize($customJs) > 0) {
        wp_enqueue_script(
            'ragnamox-child-custom',
            get_stylesheet_directory_uri() . '/assets/js/custom.js',
            [],
            (string) filemtime($customJs),
            ['strategy' => 'defer', 'in_footer' => true]
        );
    }
}, 20);

/**
 * Add your custom PHP functions, shortcodes, and WordPress/WooCommerce hooks below.
 */
