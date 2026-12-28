<?php
declare(strict_types=1);

namespace Ragnamox\Domain;


if (!defined('ABSPATH')) {
    exit;
}
final class IdGenerator
{
    public const PREFIX = 'rgmx_';

    public static function elementId(): string
    {
        return self::PREFIX . bin2hex(random_bytes(3));
    }

    public static function isValid(string $id): bool
    {
        return (bool) preg_match('/^[a-z][a-z0-9_-]{2,40}$/i', $id);
    }
}
