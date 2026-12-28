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
     * Return settings safe for client responses (never expose raw token hash).
     *
     * @return array<string, mixed>
     */
    public function getPublicView(): array
    {
        $settings = $this->getAll();
        $hasToken = is_string($settings['mcp_token_hash']) && $settings['mcp_token_hash'] !== '';
        unset($settings['mcp_token_hash']);
        $settings['mcp_token_configured'] = $hasToken;

        return $settings;
    }
}
