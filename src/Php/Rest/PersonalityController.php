<?php
declare(strict_types=1);

namespace Ragnamok\Rest;


if (!defined('ABSPATH')) {
    exit;
}

use Ragnamok\Admin\SettingsRepository;
use Ragnamok\Core\CapabilityManager;
use Ragnamok\Personality\JokeCacheService;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

final class PersonalityController extends BaseController
{
    public function __construct(
        private readonly JokeCacheService $jokes,
        private readonly SettingsRepository $settings,
    ) {
    }

    public function registerRoutes(): void
    {
        register_rest_route(self::NAMESPACE, '/personality/jokes/refresh', [
            [
                'methods' => WP_REST_Server::CREATABLE,
                'callback' => [$this, 'refreshJokes'],
                'permission_callback' => fn(): bool => CapabilityManager::currentUserCan(CapabilityManager::CAP_USE_BUILDER),
            ],
        ]);
    }

    /**
     * @param WP_REST_Request<array<string, mixed>> $request
     */
    public function refreshJokes(WP_REST_Request $request): WP_REST_Response
    {
        if ((bool) $this->settings->get('client_mode_enabled', false)) {
            return $this->ok(['ok' => false, 'jokes' => [], 'source' => 'client_mode'], 403);
        }

        $body = $this->jsonBody($request);
        $force = !empty($body['force']);
        $result = $this->jokes->refreshFromApi($force);

        return $this->ok($result, 200);
    }
}
