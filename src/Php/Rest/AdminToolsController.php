<?php
declare(strict_types=1);

namespace Ragnamok\Rest;


if (!defined('ABSPATH')) {
    exit;
}

use Ragnamok\Admin\SettingsRepository;
use Ragnamok\Components\ComponentRepository;
use Ragnamok\Forms\SubmissionTableSchema;
use Ragnamok\Mcp\McpToolRegistry;
use Ragnamok\Storage\PageContentRepository;
use Ragnamok\Styling\DerivedCssCacheStore;
use Ragnamok\Templates\TemplatePostType;
use WP_REST_Response;
use WP_REST_Server;

final class AdminToolsController extends BaseController
{
    public function __construct(
        private readonly DerivedCssCacheStore $cacheStore,
        private readonly ComponentRepository $components,
        private readonly SettingsRepository $settingsRepository,
        private readonly McpToolRegistry $mcpTools,
    ) {
    }

    public function registerRoutes(): void
    {
        register_rest_route(self::NAMESPACE, '/tools/stats', [
            [
                'methods' => WP_REST_Server::READABLE,
                'callback' => [$this, 'getStats'],
                'permission_callback' => fn(): bool => current_user_can('edit_pages'),
            ],
        ]);

        register_rest_route(self::NAMESPACE, '/tools/regenerate-css', [
            [
                'methods' => WP_REST_Server::CREATABLE,
                'callback' => [$this, 'regenerateCss'],
                'permission_callback' => fn(): bool => current_user_can('manage_options'),
            ],
        ]);

        register_rest_route(self::NAMESPACE, '/tools/test-mcp', [
            [
                'methods' => WP_REST_Server::CREATABLE,
                'callback' => [$this, 'testMcp'],
                'permission_callback' => fn(): bool => current_user_can('manage_options'),
            ],
        ]);
    }

    public function getStats(): WP_REST_Response
    {
        return new WP_REST_Response($this->collectStats(), 200);
    }

    /**
     * @return array<string, mixed>
     */
    public function collectStats(): array
    {
        global $wpdb;
        $pagesBuilt = (int) $wpdb->get_var(
            $wpdb->prepare(
                "SELECT COUNT(DISTINCT post_id) FROM {$wpdb->postmeta} WHERE meta_key = %s",
                PageContentRepository::META_KEY
            )
        );
        $counts = wp_count_posts(TemplatePostType::POST_TYPE);
        $templatesCount = is_object($counts) && isset($counts->publish) ? (int) $counts->publish : 0;
        $componentsCount = count($this->components->getAll());

        $submissionsCount = 0;
        $table = SubmissionTableSchema::tableName();
        if ($wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', $wpdb->esc_like($table))) === $table) {
            $submissionsCount = (int) $wpdb->get_var("SELECT COUNT(*) FROM {$table}");
        }

        $upload = wp_upload_dir();
        $cacheDir = trailingslashit($upload['basedir']) . 'ragnamok/css';
        $cacheFiles = 0;
        $cacheBytes = 0;
        if (is_dir($cacheDir)) {
            $files = glob($cacheDir . '/post-*.css');
            if (is_array($files)) {
                $cacheFiles = count($files);
                foreach ($files as $f) {
                    if (is_file($f)) {
                        $cacheBytes += (int) filesize($f);
                    }
                }
            }
        }

        $seoPlugin = '';
        if (defined('RANK_MATH_VERSION')) {
            $seoPlugin = 'Rank Math';
        } elseif (defined('WPSEO_VERSION')) {
            $seoPlugin = 'Yoast SEO';
        } elseif (defined('SEOPRESS_VERSION')) {
            $seoPlugin = 'SEOPress';
        }

        return [
            'pages_built' => $pagesBuilt,
            'templates_count' => $templatesCount,
            'components_count' => $componentsCount,
            'submissions_count' => $submissionsCount,
            'css_cache_files' => $cacheFiles,
            'css_cache_bytes' => $cacheBytes,
            'seo_plugin_active' => $seoPlugin,
            'uploads_writable' => is_writable($upload['basedir']),
            'mcp_tools_count' => count($this->mcpTools->list()),
        ];
    }

    public function regenerateCss(): WP_REST_Response
    {
        $this->cacheStore->invalidateAll();
        return new WP_REST_Response([
            'ok' => true,
            'message' => 'Derived CSS cache cleared. Pages will recompile fresh stylesheets on next visit.',
            'stats' => $this->collectStats(),
        ], 200);
    }

    public function testMcp(): WP_REST_Response
    {
        $enabled = (bool) $this->settingsRepository->get('enable_mcp_server', true);
        $tokenHash = (string) $this->settingsRepository->get('mcp_token_hash', '');
        $toolsCount = count($this->mcpTools->list());
        $ok = $enabled && $tokenHash !== '' && $toolsCount > 0;

        return new WP_REST_Response([
            'ok' => $ok,
            'enabled' => $enabled,
            'token_configured' => $tokenHash !== '',
            'tools_count' => $toolsCount,
            'message' => $ok
                ? "MCP server ready ({$toolsCount} tools active)."
                : (!$enabled ? 'MCP server is currently disabled.' : 'MCP Bearer token is not configured yet.'),
        ], 200);
    }
}
