<?php
declare(strict_types=1);

namespace Ragnamok\Admin;


if (!defined('ABSPATH')) {
    exit;
}
final class SettingsSanitizer
{
    /**
     * @param array<string, mixed> $input
     * @param array<string, mixed> $existing
     * @return array<string, mixed>
     */
    public function sanitize(array $input, array $existing): array
    {
        $defaults = SettingsSchema::defaults();
        $base = array_merge($defaults, $existing);

        $postTypes = $base['post_types'];
        if (isset($input['post_types']) && is_array($input['post_types'])) {
            $postTypes = array_values(array_unique(array_filter(array_map(
                static fn(mixed $item): string => is_string($item) ? sanitize_key($item) : '',
                $input['post_types']
            ))));
        }

        $cssMode = $base['css_output_mode'];
        if (isset($input['css_output_mode']) && is_string($input['css_output_mode'])) {
            $candidate = sanitize_key($input['css_output_mode']);
            if (in_array($candidate, SettingsSchema::allowedCssModes(), true)) {
                $cssMode = $candidate;
            }
        }

        $tokenHash = (string) $base['mcp_token_hash'];
        if ($this->toBool($input, 'mcp_token_revoke', false)) {
            $tokenHash = '';
        } elseif (isset($input['mcp_token']) && is_string($input['mcp_token']) && $input['mcp_token'] !== '') {
            $tokenHash = hash('sha256', $input['mcp_token']);
        }

        return [
            'post_types' => $postTypes,
            'css_output_mode' => $cssMode,
            'enable_cascade_layers' => $this->toBool($input, 'enable_cascade_layers', (bool) $base['enable_cascade_layers']),
            'disable_emojis' => $this->toBool($input, 'disable_emojis', (bool) $base['disable_emojis']),
            'disable_wp_embed' => $this->toBool($input, 'disable_wp_embed', (bool) $base['disable_wp_embed']),
            'disable_jquery_migrate' => $this->toBool($input, 'disable_jquery_migrate', (bool) $base['disable_jquery_migrate']),
            'disable_google_fonts' => $this->toBool($input, 'disable_google_fonts', (bool) $base['disable_google_fonts']),
            'preload_custom_fonts' => $this->toBool($input, 'preload_custom_fonts', (bool) $base['preload_custom_fonts']),
            'disable_lazy_load' => $this->toBool($input, 'disable_lazy_load', (bool) $base['disable_lazy_load']),
            'enable_seo_meta' => $this->toBool($input, 'enable_seo_meta', (bool) $base['enable_seo_meta']),
            'enable_open_graph' => $this->toBool($input, 'enable_open_graph', (bool) $base['enable_open_graph']),
            'enable_skip_links' => $this->toBool($input, 'enable_skip_links', (bool) $base['enable_skip_links']),
            'enable_dynamic_php' => $this->toBool($input, 'enable_dynamic_php', (bool) $base['enable_dynamic_php']),
            'enable_mcp_server' => $this->toBool($input, 'enable_mcp_server', (bool) $base['enable_mcp_server']),
            'mcp_token_hash' => $tokenHash,
            'maintenance_mode' => $this->toBool($input, 'maintenance_mode', (bool) $base['maintenance_mode']),
            'client_mode_enabled' => $this->toBool($input, 'client_mode_enabled', (bool) $base['client_mode_enabled']),
            'custom_head_code' => isset($input['custom_head_code']) && is_string($input['custom_head_code']) && (!function_exists('current_user_can') || current_user_can('unfiltered_html'))
                ? $input['custom_head_code']
                : (string) $base['custom_head_code'],
            'custom_footer_code' => isset($input['custom_footer_code']) && is_string($input['custom_footer_code']) && (!function_exists('current_user_can') || current_user_can('unfiltered_html'))
                ? $input['custom_footer_code']
                : (string) $base['custom_footer_code'],
        ];
    }

    /**
     * @param array<string, mixed> $input
     */
    private function toBool(array $input, string $key, bool $fallback): bool
    {
        if (!array_key_exists($key, $input)) {
            return $fallback;
        }

        return filter_var($input[$key], FILTER_VALIDATE_BOOLEAN);
    }
}
