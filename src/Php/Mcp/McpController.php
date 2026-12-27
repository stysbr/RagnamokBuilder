<?php
declare(strict_types=1);

namespace Ragnamok\Mcp;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Rest\BaseController;
use Ragnamok\Storage\SaveCoordinator;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

final class McpController extends BaseController
{
    public function __construct(
        private readonly McpAuthGuard $authGuard,
        private readonly McpDispatcher $dispatcher,
    ) {
    }

    public function registerRoutes(): void
    {
        register_rest_route(self::NAMESPACE, '/mcp', [
            [
                'methods' => WP_REST_Server::CREATABLE,
                'callback' => [$this, 'handle'],
                'permission_callback' => fn(WP_REST_Request $request): bool => $this->authGuard->authorize($request),
            ],
        ]);
    }

    /**
     * @param WP_REST_Request<array<string, mixed>> $request
     */
    public function handle(WP_REST_Request $request): WP_REST_Response
    {
        try {
            $response = $this->dispatcher->dispatch($this->jsonBody($request));
        } finally {
            SaveCoordinator::setMcpBearerContext(false);
        }
        if ($response === null) {
            return new WP_REST_Response(null, 204);
        }
        return new WP_REST_Response($response, 200);
    }
}
