<?php
declare(strict_types=1);

namespace Ragnamok\Rest;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Core\CapabilityManager;
use WP_REST_Request;
use WP_REST_Response;

abstract class BaseController
{
    public const NAMESPACE = 'ragnamok/v1';

    abstract public function registerRoutes(): void;

    protected function canManageSettings(): bool
    {
        return CapabilityManager::currentUserCan(CapabilityManager::CAP_MANAGE_SETTINGS);
    }

    /**
     * @param array<string, mixed> $data
     */
    protected function ok(array $data, int $status = 200): WP_REST_Response
    {
        return new WP_REST_Response($data, $status);
    }

    /**
     * @param WP_REST_Request<array<string, mixed>> $request
     * @return array<string, mixed>
     */
    protected function jsonBody(WP_REST_Request $request): array
    {
        $body = $request->get_json_params();
        return is_array($body) ? $body : [];
    }
}
