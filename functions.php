<?php
declare(strict_types=1);

if (!defined('ABSPATH')) {
    exit;
}

define('RAGNAMOX_VERSION', '0.2.0');
define('RAGNAMOX_THEME_DIR', get_template_directory());
define('RAGNAMOX_THEME_URI', get_template_directory_uri());

$composerAutoload = RAGNAMOX_THEME_DIR . '/vendor/autoload.php';
if (is_readable($composerAutoload)) {
    require_once $composerAutoload;
} else {
    spl_autoload_register(static function (string $class): void {
        $prefix = 'Ragnamox\\';
        if (!str_starts_with($class, $prefix)) {
            return;
        }
        $relative = str_replace('\\', '/', substr($class, strlen($prefix)));
        $file = RAGNAMOX_THEME_DIR . '/src/Php/' . $relative . '.php';
        if (is_readable($file)) {
            require_once $file;
        }
    });
}

Ragnamox\Core\ThemeKernel::boot();
