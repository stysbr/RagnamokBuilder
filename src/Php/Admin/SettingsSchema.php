<?php
declare(strict_types=1);

namespace Ragnamox\Admin;


if (!defined('ABSPATH')) {
    exit;
}
final class SettingsSchema
{
    public const OPTION_NAME = 'ragnamox_settings';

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
            'ai_provider' => 'ragnamox_gateway',
            'ai_base_url' => '',
            'ai_model' => 'gpt-4o-mini',
            'ai_api_key_encrypted' => '',
            'ai_api_key_hint' => '',
            'ai_auto_execute' => true,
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

    /**
     * @return list<string>
     */
    public static function allowedAiProviders(): array
    {
        return ['ragnamox_gateway', 'openai', 'openrouter', 'custom'];
    }

    /**
     * Default OpenAI-compatible base URLs per preset.
     *
     * @return array<string, string>
     */
    public static function aiProviderDefaults(): array
    {
        return [
            'ragnamox_gateway' => 'https://gateway.ragnamox.dev/v1',
            'openai' => 'https://api.openai.com/v1',
            'openrouter' => 'https://openrouter.ai/api/v1',
            'custom' => '',
        ];
    }
}
