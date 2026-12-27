<?php
declare(strict_types=1);

namespace Ragnamok\Core;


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
        $markPath = RAGNAMOK_THEME_DIR . '/assets/brand/ragnamok-mark.svg';
        if (is_readable($markPath)) {
            echo '<link rel="icon" type="image/svg+xml" href="' . esc_url(RAGNAMOK_THEME_URI . '/assets/brand/ragnamok-mark.svg') . '">' . "\n";
        }
    }

    public function configureThemeSupports(): void
    {
        load_theme_textdomain('ragnamok', RAGNAMOK_THEME_DIR . '/languages');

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
            'primary' => __('Primary Menu', 'ragnamok'),
            'footer' => __('Footer Menu', 'ragnamok'),
        ]);
    }

    public function registerSidebars(): void
    {
        register_sidebar([
            'name' => __('Main Sidebar', 'ragnamok'),
            'id' => 'ragnamok-main-sidebar',
            'description' => __('Default sidebar area for Ragnamok Builder.', 'ragnamok'),
            'before_widget' => '<div id="%1$s" class="rgm-widget %2$s">',
            'after_widget' => '</div>',
            'before_title' => '<h3 class="rgm-widget-title">',
            'after_title' => '</h3>',
        ]);
    }
}
