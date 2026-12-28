<?php
declare(strict_types=1);

namespace Ragnamox\Forms;


if (!defined('ABSPATH')) {
    exit;
}
final class SubmissionTableSchema
{
    public const TABLE_SUFFIX = 'ragnamox_form_submissions';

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
            form_id VARCHAR(64) NOT NULL,
            post_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
            payload LONGTEXT NOT NULL,
            ip_hash VARCHAR(64) NOT NULL DEFAULT '',
            created_at DATETIME NOT NULL,
            PRIMARY KEY (id),
            KEY idx_form_id (form_id),
            KEY idx_created_at (created_at)
        ) {$charsetCollate};";
    }
}
