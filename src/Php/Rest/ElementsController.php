<?php
declare(strict_types=1);

namespace Ragnamox\Rest;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Core\CapabilityManager;
use Ragnamox\Elements\ElementRegistry;
use WP_REST_Response;
use WP_REST_Server;

final class ElementsController extends BaseController
{
    public function __construct(
        private readonly ElementRegistry $registry,
    ) {
    }

    public function registerRoutes(): void
    {
        register_rest_route(self::NAMESPACE, '/elements/schema', [
            [
                'methods' => WP_REST_Server::READABLE,
                'callback' => [$this, 'getSchema'],
                'permission_callback' => fn(): bool => CapabilityManager::currentUserCan(CapabilityManager::CAP_USE_BUILDER),
            ],
        ]);
    }

    public function getSchema(): WP_REST_Response
    {
        return $this->ok([
            'elements' => $this->registry->schemas(),
        ]);
    }
}
