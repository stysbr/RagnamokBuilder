<?php
declare(strict_types=1);

namespace Ragnamok\QueryFilters;


if (!defined('ABSPATH')) {
    exit;
}
final class FilterIndexSchema
{
    public const TABLE_SUFFIX = 'ragnamok_filter_index';

    public static function tableName(): string
    {
        global $wpdb;
        return $wpdb->prefix . self::TABLE_SUFFIX;
    }

    public static function createTableSql(string $charsetCollate): string
    {
        $table = self::tableName();
        return "CREATE TABLE {$table} (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            object_id BIGINT UNSIGNED NOT NULL,
            filter_key VARCHAR(120) NOT NULL,
            facet_value VARCHAR(255) NOT NULL,
            facet_display VARCHAR(255) NOT NULL DEFAULT '',
            facet_num DOUBLE NULL,
            PRIMARY KEY (id),
            KEY idx_filter_lookup (filter_key, facet_value(100)),
            KEY idx_object (object_id)
        ) {$charsetCollate};";
    }
}
