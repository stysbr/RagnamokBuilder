<?php
declare(strict_types=1);

namespace Ragnamok\Rest;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Core\CapabilityManager;
use Ragnamok\Storage\PageSettingsRepository;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

final class PageSettingsController extends BaseController
{
    private const ALLOWED_ROBOTS = ['noindex', 'nofollow', 'noarchive', 'nosnippet', 'noimageindex', 'notranslate'];

    public function __construct(
        private readonly PageSettingsRepository $pageSettingsRepository,
    ) {
    }

    public function registerRoutes(): void
    {
        register_rest_route(self::NAMESPACE, '/pages/(?P<id>\d+)/settings', [
            [
                'methods' => WP_REST_Server::READABLE,
                'callback' => [$this, 'getSettings'],
                'permission_callback' => fn(): bool => CapabilityManager::currentUserCan(CapabilityManager::CAP_USE_BUILDER),
            ],
            [
                'methods' => WP_REST_Server::EDITABLE,
                'callback' => [$this, 'saveSettings'],
                'permission_callback' => fn(): bool => CapabilityManager::currentUserCan(CapabilityManager::CAP_USE_BUILDER),
            ],
        ]);
    }

    /**
     * @param WP_REST_Request<array<string, mixed>> $request
     */
    public function getSettings(WP_REST_Request $request): WP_REST_Response
    {
        $postId = absint($request['id']);
        if (get_post($postId) === null) {
            return $this->ok(['error' => 'Post not found.'], 404);
        }
        if (!current_user_can('edit_post', $postId)) {
            return $this->ok(['error' => 'Forbidden.'], 403);
        }

        return $this->ok([
            'postId' => $postId,
            'settings' => $this->pageSettingsRepository->get($postId),
            'canUnfilteredHtml' => current_user_can('unfiltered_html'),
        ]);
    }

    /**
     * @param WP_REST_Request<array<string, mixed>> $request
     */
    public function saveSettings(WP_REST_Request $request): WP_REST_Response
    {
        $postId = absint($request['id']);
        if (get_post($postId) === null) {
            return $this->ok(['error' => 'Post not found.'], 404);
        }
        if (!current_user_can('edit_post', $postId)) {
            return $this->ok(['error' => 'Forbidden.'], 403);
        }

        $body = $this->jsonBody($request);
        $raw = isset($body['settings']) && is_array($body['settings']) ? $body['settings'] : $body;
        $existing = $this->pageSettingsRepository->get($postId);

        $robots = isset($existing['meta_robots']) && is_array($existing['meta_robots'])
            ? array_values(array_unique(array_intersect(array_map('strval', $existing['meta_robots']), self::ALLOWED_ROBOTS)))
            : [];
        if (array_key_exists('meta_robots', $raw) && is_array($raw['meta_robots'])) {
            $robots = array_values(array_unique(array_intersect(array_map('strval', $raw['meta_robots']), self::ALLOWED_ROBOTS)));
        }

        $headCode = isset($existing['page_head_code']) && is_string($existing['page_head_code']) ? $existing['page_head_code'] : '';
        if (array_key_exists('page_head_code', $raw) && is_string($raw['page_head_code']) && current_user_can('unfiltered_html')) {
            $headCode = $raw['page_head_code'];
        }

        $schemaJson = isset($existing['schema_json_ld']) && is_string($existing['schema_json_ld']) ? $existing['schema_json_ld'] : '';
        if (array_key_exists('schema_json_ld', $raw)) {
            $schemaJson = '';
            if (is_string($raw['schema_json_ld']) && trim($raw['schema_json_ld']) !== '') {
                $candidate = trim($raw['schema_json_ld']);
                $decoded = json_decode($candidate, true);
                if (!is_array($decoded) || json_last_error() !== JSON_ERROR_NONE) {
                    return $this->ok(['saved' => false, 'error' => 'Invalid JSON-LD syntax.'], 422);
                }
                $schemaJson = $candidate;
            }
        }

        $textField = static function (string $key, bool $multiline = false) use ($raw, $existing): string {
            if (!array_key_exists($key, $raw)) {
                return isset($existing[$key]) && is_string($existing[$key]) ? $existing[$key] : '';
            }
            if (!is_string($raw[$key])) {
                return '';
            }
            return $multiline ? sanitize_textarea_field($raw[$key]) : sanitize_text_field($raw[$key]);
        };

        $urlField = static function (string $key) use ($raw, $existing): string {
            if (!array_key_exists($key, $raw)) {
                return isset($existing[$key]) && is_string($existing[$key]) ? $existing[$key] : '';
            }
            return is_string($raw[$key]) ? esc_url_raw($raw[$key]) : '';
        };

        $sanitized = [
            'document_title' => $textField('document_title'),
            'meta_description' => $textField('meta_description', true),
            'meta_keywords' => $textField('meta_keywords'),
            'canonical_url' => $urlField('canonical_url'),
            'meta_robots' => $robots,
            'og_title' => $textField('og_title'),
            'og_description' => $textField('og_description', true),
            'og_image' => $urlField('og_image'),
            'schema_json_ld' => $schemaJson,
            'page_head_code' => $headCode,
            'body_classes' => $textField('body_classes'),
            'disable_lazy_load' => array_key_exists('disable_lazy_load', $raw)
                ? !empty($raw['disable_lazy_load'])
                : !empty($existing['disable_lazy_load']),
        ];

        $this->pageSettingsRepository->save($postId, $sanitized);
        return $this->ok([
            'saved' => true,
            'settings' => $sanitized,
            'canUnfilteredHtml' => current_user_can('unfiltered_html'),
        ]);
    }
}
