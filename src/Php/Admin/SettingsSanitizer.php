<?php
declare(strict_types=1);

namespace Ragnamox\Admin;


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

        $aiProvider = is_string($base['ai_provider'] ?? null) ? $base['ai_provider'] : 'ragnamox_gateway';
        if (isset($input['ai_provider']) && is_string($input['ai_provider'])) {
            $candidate = sanitize_key($input['ai_provider']);
            if (in_array($candidate, SettingsSchema::allowedAiProviders(), true)) {
                $aiProvider = $candidate;
            }
        }

        $aiBaseUrl = is_string($base['ai_base_url'] ?? null) ? $base['ai_base_url'] : '';
        if (array_key_exists('ai_base_url', $input) && is_string($input['ai_base_url'])) {
            $candidateUrl = trim(esc_url_raw($input['ai_base_url']));
            if ($candidateUrl === '') {
                $aiBaseUrl = '';
            } elseif (SecretCipher::isSafeGatewayUrl($candidateUrl)) {
                $aiBaseUrl = rtrim($candidateUrl, '/');
            }
        }

        $aiModel = is_string($base['ai_model'] ?? null) && $base['ai_model'] !== '' ? $base['ai_model'] : 'gpt-4o-mini';
        if (isset($input['ai_model']) && is_string($input['ai_model'])) {
            $candidateModel = preg_replace('/[^a-zA-Z0-9._:\/-]/', '', trim($input['ai_model'])) ?? '';
            if ($candidateModel !== '') {
                $aiModel = substr($candidateModel, 0, 120);
            }
        }

        $aiKeyEncrypted = (string) ($base['ai_api_key_encrypted'] ?? '');
        $aiKeyHint = (string) ($base['ai_api_key_hint'] ?? '');
        if ($this->toBool($input, 'ai_api_key_revoke', false)) {
            $aiKeyEncrypted = '';
            $aiKeyHint = '';
        } elseif (isset($input['ai_api_key']) && is_string($input['ai_api_key']) && trim($input['ai_api_key']) !== '') {
            $rawKey = trim($input['ai_api_key']);
            $encrypted = SecretCipher::encrypt($rawKey);
            if ($encrypted !== '') {
                $aiKeyEncrypted = $encrypted;
                $aiKeyHint = SecretCipher::mask($rawKey);
            }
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
            'ai_provider' => $aiProvider,
            'ai_base_url' => $aiBaseUrl,
            'ai_model' => $aiModel,
            'ai_api_key_encrypted' => $aiKeyEncrypted,
            'ai_api_key_hint' => $aiKeyHint,
            'ai_auto_execute' => $this->toBool($input, 'ai_auto_execute', (bool) ($base['ai_auto_execute'] ?? true)),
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
