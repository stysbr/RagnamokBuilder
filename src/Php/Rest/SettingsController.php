<?php
declare(strict_types=1);

namespace Ragnamok\Rest;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Admin\SettingsRepository;
use Ragnamok\Core\SystemInfoService;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

final class SettingsController extends BaseController
{
    public function __construct(
        private readonly SettingsRepository $settingsRepository,
        private readonly SystemInfoService $systemInfoService,
    ) {
    }

    public function registerRoutes(): void
    {
        register_rest_route(self::NAMESPACE, '/settings', [
            [
                'methods' => WP_REST_Server::READABLE,
                'callback' => [$this, 'getSettings'],
                'permission_callback' => fn(): bool => $this->canManageSettings(),
            ],
            [
                'methods' => WP_REST_Server::EDITABLE,
                'callback' => [$this, 'updateSettings'],
                'permission_callback' => fn(): bool => $this->canManageSettings(),
            ],
        ]);
    }

    public function getSettings(): WP_REST_Response
    {
        return $this->ok([
            'settings' => $this->settingsRepository->getPublicView(),
            'systemInfo' => $this->systemInfoService->collect(),
        ]);
    }

    /**
     * @param WP_REST_Request<array<string, mixed>> $request
     */
    public function updateSettings(WP_REST_Request $request): WP_REST_Response
    {
        $this->settingsRepository->update($this->jsonBody($request));
        do_action('ragnamok_global_styles_updated');

        return $this->ok([
            'saved' => true,
            'settings' => $this->settingsRepository->getPublicView(),
        ]);
    }
}
