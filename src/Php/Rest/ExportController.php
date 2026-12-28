<?php
declare(strict_types=1);

namespace Ragnamox\Rest;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Core\CapabilityManager;
use Ragnamox\Exporter\PackageExporter;
use Ragnamox\Exporter\PackageImporter;
use Ragnamox\Exporter\StandaloneThemeCompiler;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

final class ExportController extends BaseController
{
    public function __construct(
        private readonly PackageExporter $exporter,
        private readonly PackageImporter $importer,
        private readonly StandaloneThemeCompiler $themeCompiler,
    ) {
    }

    public function registerRoutes(): void
    {
        $canExport = fn(): bool => CapabilityManager::currentUserCan(CapabilityManager::CAP_EXPORT_THEME);

        register_rest_route(self::NAMESPACE, '/export/package', [
            ['methods' => WP_REST_Server::CREATABLE, 'callback' => [$this, 'exportPackage'], 'permission_callback' => $canExport],
        ]);
        register_rest_route(self::NAMESPACE, '/import/package', [
            ['methods' => WP_REST_Server::CREATABLE, 'callback' => [$this, 'importPackage'], 'permission_callback' => $canExport],
        ]);
        register_rest_route(self::NAMESPACE, '/export/standalone-theme', [
            ['methods' => WP_REST_Server::CREATABLE, 'callback' => [$this, 'exportTheme'], 'permission_callback' => $canExport],
        ]);
        register_rest_route(self::NAMESPACE, '/export/standalone-theme/download', [
            ['methods' => WP_REST_Server::READABLE, 'callback' => [$this, 'downloadTheme'], 'permission_callback' => $canExport],
        ]);
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function exportPackage(WP_REST_Request $request): WP_REST_Response
    {
        $body = $this->jsonBody($request);
        $ids = array_map('intval', isset($body['pageIds']) && is_array($body['pageIds']) ? $body['pageIds'] : []);
        return $this->ok($this->exporter->exportPackage($ids));
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function importPackage(WP_REST_Request $request): WP_REST_Response
    {
        return $this->ok($this->importer->importPackage($this->jsonBody($request)));
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function exportTheme(WP_REST_Request $request): WP_REST_Response
    {
        $body = $this->jsonBody($request);
        $ids = array_map('intval', isset($body['pageIds']) && is_array($body['pageIds']) ? $body['pageIds'] : []);
        $res = $this->themeCompiler->buildZip([
            'name' => isset($body['name']) && is_string($body['name']) ? $body['name'] : 'Ragnamox Export',
            'slug' => isset($body['slug']) && is_string($body['slug']) ? $body['slug'] : 'ragnamox-export',
        ], $ids);

        return $this->ok($res, !empty($res['ok']) ? 200 : 422);
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function downloadTheme(WP_REST_Request $request): WP_REST_Response
    {
        $file = isset($request['file']) && is_string($request['file']) ? basename($request['file']) : '';
        if (!preg_match('/^[a-z0-9_-]+-[a-f0-9]{16}\.zip$/', $file)) {
            return $this->ok(['ok' => false, 'error' => 'Invalid archive filename.'], 400);
        }

        $upload = wp_upload_dir();
        $baseDir = realpath(trailingslashit($upload['basedir']) . 'ragnamox/exports');
        $target = $baseDir !== false ? realpath(trailingslashit($baseDir) . $file) : false;
        if ($baseDir === false || $target === false || !str_starts_with($target, trailingslashit($baseDir)) || !is_file($target)) {
            return $this->ok(['ok' => false, 'error' => 'Archive not found.'], 404);
        }

        $size = filesize($target);
        header('Content-Type: application/zip');
        header('Content-Disposition: attachment; filename="' . $file . '"');
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: no-store, no-cache, must-revalidate');
        if (is_int($size)) {
            header('Content-Length: ' . $size);
        }
        readfile($target);
        exit;
    }
}
