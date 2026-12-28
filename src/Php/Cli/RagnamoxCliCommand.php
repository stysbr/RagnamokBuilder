<?php
declare(strict_types=1);

namespace Ragnamox\Cli;


if (!defined('ABSPATH')) {
    exit;
}
final class RagnamoxCliCommand
{
    public function register(): void
    {
        if (!defined('WP_CLI') || !WP_CLI) {
            return;
        }

        \WP_CLI::add_command('ragnamox status', [$this, 'status']);
    }

    public function status(): void
    {
        \WP_CLI::success(sprintf(
            'Ragnamox Builder v%s active (zero external license calls).',
            defined('RAGNAMOX_VERSION') ? RAGNAMOX_VERSION : '0.1.0'
        ));
    }
}
