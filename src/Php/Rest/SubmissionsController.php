<?php
declare(strict_types=1);

namespace Ragnamok\Rest;


if (!defined('ABSPATH')) {
    exit;
}

use Ragnamok\Forms\SubmissionTableSchema;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

final class SubmissionsController extends BaseController
{
    public function registerRoutes(): void
    {
        register_rest_route(self::NAMESPACE, '/submissions', [
            [
                'methods' => WP_REST_Server::READABLE,
                'callback' => [$this, 'listSubmissions'],
                'permission_callback' => fn(): bool => current_user_can('manage_options'),
            ],
        ]);

        register_rest_route(self::NAMESPACE, '/submissions/(?P<id>\d+)', [
            [
                'methods' => WP_REST_Server::DELETABLE,
                'callback' => [$this, 'deleteSubmission'],
                'permission_callback' => fn(): bool => current_user_can('manage_options'),
            ],
        ]);

        register_rest_route(self::NAMESPACE, '/submissions/export-csv', [
            [
                'methods' => WP_REST_Server::READABLE,
                'callback' => [$this, 'exportCsv'],
                'permission_callback' => fn(): bool => current_user_can('manage_options'),
            ],
        ]);
    }

    /**
     * @param WP_REST_Request<array<string, mixed>> $request
     */
    public function listSubmissions(WP_REST_Request $request): WP_REST_Response
    {
        global $wpdb;
        $table = SubmissionTableSchema::tableName();
        if ($wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', $wpdb->esc_like($table))) !== $table) {
            return new WP_REST_Response(['items' => [], 'total' => 0, 'forms' => []], 200);
        }

        $formId = sanitize_key((string) ($request->get_param('form_id') ?? ''));
        $query = sanitize_text_field((string) ($request->get_param('q') ?? ''));
        $limit = max(1, min(200, (int) ($request->get_param('limit') ?? 50)));
        $offset = max(0, (int) ($request->get_param('offset') ?? 0));

        $where = ['1=1'];
        $params = [];
        if ($formId !== '') {
            $where[] = 'form_id = %s';
            $params[] = $formId;
        }
        if ($query !== '') {
            $like = '%' . $wpdb->esc_like($query) . '%';
            $where[] = '(payload LIKE %s OR form_id LIKE %s)';
            $params[] = $like;
            $params[] = $like;
        }
        $whereSql = implode(' AND ', $where);

        $countSql = "SELECT COUNT(*) FROM {$table} WHERE {$whereSql}";
        $total = $params !== []
            ? (int) $wpdb->get_var($wpdb->prepare($countSql, ...$params))
            : (int) $wpdb->get_var($countSql);

        $listSql = "SELECT id, form_id, post_id, payload, created_at FROM {$table} WHERE {$whereSql} ORDER BY id DESC LIMIT %d OFFSET %d";
        $rows = $wpdb->get_results($wpdb->prepare($listSql, ...array_merge($params, [$limit, $offset])), ARRAY_A);
        $forms = $wpdb->get_col("SELECT DISTINCT form_id FROM {$table} ORDER BY form_id ASC");

        $items = [];
        foreach (is_array($rows) ? $rows : [] as $row) {
            $decoded = json_decode((string) ($row['payload'] ?? '{}'), true);
            $items[] = [
                'id' => (int) ($row['id'] ?? 0),
                'form_id' => (string) ($row['form_id'] ?? ''),
                'post_id' => (int) ($row['post_id'] ?? 0),
                'payload' => is_array($decoded) ? $decoded : [],
                'created_at' => (string) ($row['created_at'] ?? ''),
            ];
        }

        return new WP_REST_Response([
            'items' => $items,
            'total' => $total,
            'forms' => is_array($forms) ? array_values($forms) : [],
        ], 200);
    }

    /**
     * @param WP_REST_Request<array<string, mixed>> $request
     */
    public function deleteSubmission(WP_REST_Request $request): WP_REST_Response
    {
        global $wpdb;
        $id = absint($request->get_param('id'));
        if ($id <= 0) {
            return new WP_REST_Response(['error' => 'Invalid submission ID.'], 400);
        }
        $table = SubmissionTableSchema::tableName();
        $deleted = $wpdb->delete($table, ['id' => $id], ['%d']);
        return new WP_REST_Response(['deleted' => (bool) $deleted, 'id' => $id], 200);
    }

    /**
     * @param WP_REST_Request<array<string, mixed>> $request
     */
    public function exportCsv(WP_REST_Request $request): WP_REST_Response
    {
        global $wpdb;
        $table = SubmissionTableSchema::tableName();
        if ($wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', $wpdb->esc_like($table))) !== $table) {
            return new WP_REST_Response(['csv' => "id,form_id,post_id,created_at,payload\n", 'count' => 0], 200);
        }

        $formId = sanitize_key((string) ($request->get_param('form_id') ?? ''));
        $rows = $formId !== ''
            ? $wpdb->get_results($wpdb->prepare("SELECT id, form_id, post_id, payload, created_at FROM {$table} WHERE form_id = %s ORDER BY id DESC LIMIT 2000", $formId), ARRAY_A)
            : $wpdb->get_results("SELECT id, form_id, post_id, payload, created_at FROM {$table} ORDER BY id DESC LIMIT 2000", ARRAY_A);

        $rows = is_array($rows) ? $rows : [];
        $allKeys = [];
        $decodedRows = [];
        foreach ($rows as $row) {
            $payload = json_decode((string) ($row['payload'] ?? '{}'), true);
            $payload = is_array($payload) ? $payload : [];
            foreach (array_keys($payload) as $k) {
                $allKeys[(string) $k] = true;
            }
            $decodedRows[] = [$row, $payload];
        }
        $fieldKeys = array_keys($allKeys);
        sort($fieldKeys);

        $safeCell = static function (string $value): string {
            $trimmed = $value;
            $leading = ltrim($trimmed, " \t\r\n");
            if ($trimmed !== '' && (in_array($trimmed[0], ['=', '+', '-', '@', "\t", "\r", "\n"], true) || ($leading !== '' && in_array($leading[0], ['=', '+', '-', '@'], true)))) {
                $trimmed = "'" . $trimmed;
            }
            return '"' . str_replace('"', '""', $trimmed) . '"';
        };

        $headers = array_merge(['id', 'form_id', 'post_id', 'created_at'], $fieldKeys);
        $lines = [implode(',', array_map($safeCell, $headers))];
        foreach ($decodedRows as [$row, $payload]) {
            $cells = [
                (string) ($row['id'] ?? ''),
                (string) ($row['form_id'] ?? ''),
                (string) ($row['post_id'] ?? ''),
                (string) ($row['created_at'] ?? ''),
            ];
            foreach ($fieldKeys as $fk) {
                $val = $payload[$fk] ?? '';
                $cells[] = is_scalar($val) ? (string) $val : (string) wp_json_encode($val);
            }
            $lines[] = implode(',', array_map($safeCell, $cells));
        }

        return new WP_REST_Response([
            'csv' => implode("\n", $lines),
            'count' => count($decodedRows),
        ], 200);
    }
}
