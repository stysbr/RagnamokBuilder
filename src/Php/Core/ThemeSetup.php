<?php
declare(strict_types=1);

namespace Ragnamox\Core;


if (!defined('ABSPATH')) {
    exit;
}
final class ThemeSetup
{
    public function register(): void
    {
        add_action('after_setup_theme', [$this, 'configureThemeSupports']);
        add_action('widgets_init', [$this, 'registerSidebars']);
        add_action('wp_head', [$this, 'renderDefaultFavicon'], 4);
    }

    public function renderDefaultFavicon(): void
    {
        if (function_exists('has_site_icon') && has_site_icon()) {
            return;
        }
        $markPath = RAGNAMOX_THEME_DIR . '/assets/brand/ragnamox-mark.svg';
        if (is_readable($markPath)) {
            echo '<link rel="icon" type="image/svg+xml" href="' . esc_url(RAGNAMOX_THEME_URI . '/assets/brand/ragnamox-mark.svg') . '">' . "\n";
        }
    }

    public function configureThemeSupports(): void
    {
        load_theme_textdomain('ragnamox', RAGNAMOX_THEME_DIR . '/languages');

        add_theme_support('title-tag');
        add_theme_support('post-thumbnails');
        add_theme_support('automatic-feed-links');
        add_theme_support('custom-logo');
        add_theme_support('woocommerce');
        add_theme_support('html5', [
            'search-form',
            'comment-form',
            'comment-list',
            'gallery',
            'caption',
            'style',
            'script',
        ]);

        register_nav_menus([
            'primary' => __('Primary Menu', 'ragnamox'),
            'footer' => __('Footer Menu', 'ragnamox'),
        ]);
    }

    public function registerSidebars(): void
    {
        register_sidebar([
            'name' => __('Main Sidebar', 'ragnamox'),
            'id' => 'ragnamox-main-sidebar',
            'description' => __('Default sidebar area for Ragnamox Builder.', 'ragnamox'),
            'before_widget' => '<div id="%1$s" class="rgmx-widget %2$s">',
            'after_widget' => '</div>',
            'before_title' => '<h3 class="rgmx-widget-title">',
            'after_title' => '</h3>',
        ]);
    }
}
