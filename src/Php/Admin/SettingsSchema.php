<?php
declare(strict_types=1);

namespace Ragnamok\Admin;


if (!defined('ABSPATH')) {
    exit;
}
final class SettingsSchema
{
    public const OPTION_NAME = 'ragnamok_settings';

    /**
     * @return array<string, mixed>
     */
    public static function defaults(): array
    {
        return [
            'post_types' => ['page', 'post'],
            'css_output_mode' => 'external',
            'enable_cascade_layers' => true,
            'disable_emojis' => true,
            'disable_wp_embed' => true,
            'disable_jquery_migrate' => true,
            'disable_google_fonts' => false,
            'preload_custom_fonts' => true,
            'disable_lazy_load' => false,
            'enable_seo_meta' => true,
            'enable_open_graph' => true,
            'enable_skip_links' => true,
            'enable_dynamic_php' => false,
            'enable_mcp_server' => true,
            'mcp_token_hash' => '',
            'maintenance_mode' => false,
            'client_mode_enabled' => false,
            'custom_head_code' => '',
            'custom_footer_code' => '',
        ];
    }

    /**
     * @return list<string>
     */
    public static function allowedCssModes(): array
    {
        return ['external', 'inline'];
    }
}
