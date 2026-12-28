<?php
declare(strict_types=1);

namespace Ragnamox\Admin;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Encrypts and decrypts BYOK API keys at rest using WordPress salts.
 * Prefers libsodium (XSalsa20-Poly1305) with AES-256-GCM fallback.
 */
final class SecretCipher
{
    private const PREFIX_SODIUM = 'v1:sodium:';
    private const PREFIX_GCM = 'v1:gcm:';

    public static function encrypt(string $plaintext): string
    {
        $plaintext = trim($plaintext);
        if ($plaintext === '') {
            return '';
        }

        $key = self::deriveKey();

        if (function_exists('sodium_crypto_secretbox')) {
            $nonce = random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
            $cipher = sodium_crypto_secretbox($plaintext, $nonce, $key);
            return self::PREFIX_SODIUM . base64_encode($nonce . $cipher);
        }

        if (function_exists('openssl_encrypt')) {
            $iv = random_bytes(12);
            $tag = '';
            $cipher = openssl_encrypt($plaintext, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag);
            if ($cipher === false) {
                return '';
            }
            return self::PREFIX_GCM . base64_encode($iv . $tag . $cipher);
        }

        return '';
    }

    public static function decrypt(string $encoded): string
    {
        if ($encoded === '') {
            return '';
        }

        $key = self::deriveKey();

        if (str_starts_with($encoded, self::PREFIX_SODIUM) && function_exists('sodium_crypto_secretbox_open')) {
            $raw = base64_decode(substr($encoded, strlen(self::PREFIX_SODIUM)), true);
            if ($raw === false || strlen($raw) <= SODIUM_CRYPTO_SECRETBOX_NONCEBYTES) {
                return '';
            }
            $nonce = substr($raw, 0, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
            $cipher = substr($raw, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
            $plain = sodium_crypto_secretbox_open($cipher, $nonce, $key);
            return is_string($plain) ? $plain : '';
        }

        if (str_starts_with($encoded, self::PREFIX_GCM) && function_exists('openssl_decrypt')) {
            $raw = base64_decode(substr($encoded, strlen(self::PREFIX_GCM)), true);
            if ($raw === false || strlen($raw) <= 28) {
                return '';
            }
            $iv = substr($raw, 0, 12);
            $tag = substr($raw, 12, 16);
            $cipher = substr($raw, 28);
            $plain = openssl_decrypt($cipher, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag);
            return is_string($plain) ? $plain : '';
        }

        return '';
    }

    public static function mask(string $secret): string
    {
        $secret = trim($secret);
        $len = strlen($secret);
        if ($len === 0) {
            return '';
        }
        if ($len <= 8) {
            return str_repeat('•', max(4, $len - 2)) . substr($secret, -2);
        }

        return substr($secret, 0, 4) . '…' . substr($secret, -4);
    }

    /**
     * SSRF guard for custom OpenAI-compatible gateway URLs.
     */
    public static function isSafeGatewayUrl(string $url): bool
    {
        $url = trim($url);
        if ($url === '') {
            return false;
        }

        $parts = wp_parse_url($url);
        if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) {
            return false;
        }

        $scheme = strtolower((string) $parts['scheme']);
        $host = strtolower(trim((string) $parts['host'], '[]'));

        if ($scheme !== 'https' && $scheme !== 'http') {
            return false;
        }

        $isLocalDev = (defined('WP_DEBUG') && WP_DEBUG)
            || (function_exists('wp_get_environment_type') && in_array(wp_get_environment_type(), ['local', 'development'], true));

        $localHosts = ['localhost', '127.0.0.1', '::1', 'host.docker.internal'];
        if (in_array($host, $localHosts, true)) {
            return $isLocalDev;
        }

        if ($scheme !== 'https') {
            return false;
        }

        // Reject raw private/reserved IP literals.
        if (filter_var($host, FILTER_VALIDATE_IP) !== false) {
            return filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) !== false;
        }

        // Reject cloud metadata hostnames.
        if ($host === 'metadata.google.internal' || str_ends_with($host, '.internal')) {
            return false;
        }

        // Resolve DNS if available to prevent DNS rebinding to internal ranges.
        if (function_exists('gethostbynamel')) {
            $ips = @gethostbynamel($host);
            if (is_array($ips)) {
                foreach ($ips as $ip) {
                    if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
                        return false;
                    }
                }
            }
        }

        return true;
    }

    private static function deriveKey(): string
    {
        $salt = function_exists('wp_salt')
            ? wp_salt('auth')
            : (defined('AUTH_KEY') ? (string) AUTH_KEY : 'ragnamox-fallback-key');

        return hash('sha256', $salt . '|ragnamox_ai_gateway_v1', true);
    }
}
