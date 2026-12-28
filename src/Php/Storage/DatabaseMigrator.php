<?php
declare(strict_types=1);

namespace Ragnamox\Storage;

if (!defined('ABSPATH')) {
    exit;
}

use Ragnamox\Forms\SubmissionTableSchema;
use Ragnamox\QueryFilters\FilterIndexSchema;

final class DatabaseMigrator
{
    public const DB_VERSION_OPTION = 'ragnamox_db_version';
    public const CURRENT_VERSION = '1.0.0';

    public function register(): void
    {
        add_action('after_switch_theme', [$this, 'migrate']);
    }

    public function migrate(): void
    {
        if (get_option(self::DB_VERSION_OPTION) === self::CURRENT_VERSION) {
            return;
        }

        require_once ABSPATH . 'wp-admin/includes/upgrade.php';
        global $wpdb;
        $charset = $wpdb->get_charset_collate();

        dbDelta(FilterIndexSchema::createTableSql($charset));
        dbDelta(SubmissionTableSchema::createTableSql($charset));

        update_option(self::DB_VERSION_OPTION, self::CURRENT_VERSION, false);
    }
}
