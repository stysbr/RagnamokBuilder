<?php
declare(strict_types=1);

namespace Ragnamok\Cli;


if (!defined('ABSPATH')) {
    exit;
}
final class RagnamokCliCommand
{
    public function register(): void
    {
        if (!defined('WP_CLI') || !WP_CLI) {
            return;
        }

        \WP_CLI::add_command('ragnamok status', [$this, 'status']);
    }

    public function status(): void
    {
        \WP_CLI::success(sprintf(
            'Ragnamok Builder v%s active (zero external license calls).',
            defined('RAGNAMOK_VERSION') ? RAGNAMOK_VERSION : '0.1.0'
        ));
    }
}
