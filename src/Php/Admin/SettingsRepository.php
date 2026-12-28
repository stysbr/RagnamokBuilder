<?php
declare(strict_types=1);

namespace Ragnamox\Admin;


if (!defined('ABSPATH')) {
    exit;
}
final class SettingsRepository
{
    public function __construct(
        private readonly SettingsSanitizer $sanitizer,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function getAll(): array
    {
        $stored = get_option(SettingsSchema::OPTION_NAME, []);
        if (!is_array($stored)) {
            $stored = [];
        }

        return array_merge(SettingsSchema::defaults(), $stored);
    }

    public function get(string $key, mixed $default = null): mixed
    {
        $all = $this->getAll();
        return $all[$key] ?? $default;
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>
     */
    public function update(array $input): array
    {
        $sanitized = $this->sanitizer->sanitize($input, $this->getAll());
        update_option(SettingsSchema::OPTION_NAME, $sanitized, false);

        return $sanitized;
    }

    /**
     * Return settings safe for client responses (never expose raw token hash or encrypted API key).
     *
     * @return array<string, mixed>
     */
    public function getPublicView(): array
    {
        $settings = $this->getAll();
        $hasToken = is_string($settings['mcp_token_hash']) && $settings['mcp_token_hash'] !== '';
        unset($settings['mcp_token_hash']);
        $settings['mcp_token_configured'] = $hasToken;

        $hasAiKey = is_string($settings['ai_api_key_encrypted'] ?? null) && $settings['ai_api_key_encrypted'] !== '';
        unset($settings['ai_api_key_encrypted']);
        $settings['ai_api_key_configured'] = $hasAiKey;
        $settings['ai_api_key_hint'] = $hasAiKey ? (string) ($settings['ai_api_key_hint'] ?? '') : '';

        return $settings;
    }

    public function getAiApiKey(): string
    {
        $encrypted = $this->get('ai_api_key_encrypted', '');
        if (!is_string($encrypted) || $encrypted === '') {
            return '';
        }

        return SecretCipher::decrypt($encrypted);
    }

    public function getResolvedAiBaseUrl(): string
    {
        $custom = trim((string) $this->get('ai_base_url', ''));
        if ($custom !== '') {
            return rtrim($custom, '/');
        }

        $provider = (string) $this->get('ai_provider', 'ragnamox_gateway');
        $defaults = SettingsSchema::aiProviderDefaults();
        return rtrim($defaults[$provider] ?? '', '/');
    }

    public function isAiConfigured(): bool
    {
        return $this->getAiApiKey() !== '' && $this->getResolvedAiBaseUrl() !== '';
    }
}
