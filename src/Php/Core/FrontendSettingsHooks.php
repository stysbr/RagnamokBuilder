<?php
declare(strict_types=1);

namespace Ragnamox\Core;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Admin\SettingsRepository;
use Ragnamox\Builder\BuilderBootstrap;

final class FrontendSettingsHooks
{
    public function __construct(
        private readonly SettingsRepository $settingsRepository,
    ) {
    }

    public function register(): void
    {
        add_action('init', [$this, 'maybeDisableEmojis']);
        add_action('wp_default_scripts', [$this, 'maybeDisableJqueryMigrate']);
        add_action('wp_footer', [$this, 'maybeDisableEmbed'], 1);
        add_action('wp_body_open', [$this, 'maybeRenderSkipLink'], 1);
        add_action('template_redirect', [$this, 'maybeMaintenanceMode'], 5);
        add_action('wp_head', [$this, 'outputCustomHeadCode'], 99);
        add_action('wp_footer', [$this, 'outputCustomFooterCode'], 99);
    }

    public function maybeDisableEmojis(): void
    {
        if (!(bool) $this->settingsRepository->get('disable_emojis', true)) {
            return;
        }

        remove_action('wp_head', 'print_emoji_detection_script', 7);
        remove_action('admin_print_scripts', 'print_emoji_detection_script');
        remove_action('wp_print_styles', 'print_emoji_styles');
        remove_action('admin_print_styles', 'print_emoji_styles');
        remove_filter('the_content_feed', 'wp_staticize_emoji');
        remove_filter('comment_text_rss', 'wp_staticize_emoji');
        remove_filter('wp_mail', 'wp_staticize_emoji_for_email');
    }

    public function maybeDisableJqueryMigrate(\WP_Scripts $scripts): void
    {
        if (is_admin() || !(bool) $this->settingsRepository->get('disable_jquery_migrate', true)) {
            return;
        }
        if (isset($scripts->registered['jquery'])) {
            $script = $scripts->registered['jquery'];
            if (is_array($script->deps)) {
                $script->deps = array_values(array_diff($script->deps, ['jquery-migrate']));
            }
        }
    }

    public function maybeRenderSkipLink(): void
    {
        if (!(bool) $this->settingsRepository->get('enable_skip_links', true)) {
            return;
        }
        echo '<a class="rgmx-skip-link" href="#main">' . esc_html__('Skip to content', 'ragnamox') . "</a>\n";
    }

    public function maybeDisableEmbed(): void
    {
        if (!(bool) $this->settingsRepository->get('disable_wp_embed', true)) {
            return;
        }

        wp_deregister_script('wp-embed');
    }

    public function maybeMaintenanceMode(): void
    {
        if (!(bool) $this->settingsRepository->get('maintenance_mode', false)) {
            return;
        }

        $rgmxParam = isset($_GET[BuilderBootstrap::QUERY_VAR]) && is_string($_GET[BuilderBootstrap::QUERY_VAR])
            ? sanitize_key((string) wp_unslash($_GET[BuilderBootstrap::QUERY_VAR]))
            : '';
        if ($rgmxParam === 'run') {
            return;
        }

        if (is_user_logged_in() && (current_user_can('edit_posts') || current_user_can('manage_options'))) {
            return;
        }

        status_header(503);
        nocache_headers();
        echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">';
        echo '<title>' . esc_html(get_bloginfo('name')) . ' — Maintenance</title>';
        echo '<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif;background:#0f172a;color:#e2e8f0;text-align:center;padding:24px}</style>';
        echo '</head><body><main><h1>' . esc_html__('Under Maintenance', 'ragnamox') . '</h1>';
        echo '<p>' . esc_html__('We are currently updating the site. Please check back shortly.', 'ragnamox') . '</p></main></body></html>';
        exit;
    }

    public function outputCustomHeadCode(): void
    {
        $code = (string) $this->settingsRepository->get('custom_head_code', '');
        if ($code !== '') {
            echo $code . "\n";
        }
    }

    public function outputCustomFooterCode(): void
    {
        $code = (string) $this->settingsRepository->get('custom_footer_code', '');
        if ($code !== '') {
            echo $code . "\n";
        }
    }
}
