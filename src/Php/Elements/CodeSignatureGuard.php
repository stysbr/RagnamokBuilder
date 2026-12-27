<?php
declare(strict_types=1);

namespace Ragnamok\Elements;


if (!defined('ABSPATH')) {
    exit;
}
final class CodeSignatureGuard
{
    public function sign(string $code): string
    {
        return hash_hmac('sha256', $code, $this->secret());
    }

    public function verify(string $code, string $signature): bool
    {
        if ($code === '' || $signature === '') {
            return false;
        }

        return hash_equals($this->sign($code), $signature);
    }

    private const SECRET_OPTION = 'ragnamok_code_signing_secret';

    private function secret(): string
    {
        if (defined('AUTH_SALT') && is_string(AUTH_SALT) && AUTH_SALT !== '' && AUTH_SALT !== 'put your unique phrase here') {
            return AUTH_SALT;
        }

        if (function_exists('get_option') && function_exists('update_option')) {
            $stored = get_option(self::SECRET_OPTION, '');
            if (is_string($stored) && strlen($stored) >= 32) {
                return $stored;
            }
            $generated = function_exists('wp_generate_password')
                ? wp_generate_password(64, true, true)
                : bin2hex(random_bytes(32));
            update_option(self::SECRET_OPTION, $generated, false);
            return $generated;
        }

        throw new \RuntimeException('No cryptographic signing salt is configured for CodeSignatureGuard.');
    }
}
