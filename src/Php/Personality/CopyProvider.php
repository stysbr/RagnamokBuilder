<?php
declare(strict_types=1);

namespace Ragnamok\Personality;


if (!defined('ABSPATH')) {
    exit;
}

final class CopyProvider
{
    public static function preloaderSubtitle(string $title, bool $clientMode): string
    {
        if ($clientMode) {
            return sprintf('Opening "%s" in Content Mode…', $title);
        }

        return sprintf('Loading "%s"…', $title);
    }
}
