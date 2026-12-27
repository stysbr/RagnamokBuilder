<?php
declare(strict_types=1);

namespace Ragnamok\Rest;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Core\CapabilityManager;
use Ragnamok\Motion\TimelineRepository;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

final class MotionController extends BaseController
{
    public function __construct(
        private readonly TimelineRepository $timelines,
    ) {
    }

    public function registerRoutes(): void
    {
        $canRead = fn(): bool => CapabilityManager::currentUserCan(CapabilityManager::CAP_USE_BUILDER);
        $canEdit = fn(): bool => CapabilityManager::canMutateStructure(CapabilityManager::CAP_USE_BUILDER);

        register_rest_route(self::NAMESPACE, '/pages/(?P<id>\d+)/timelines', [
            [
                'methods' => WP_REST_Server::READABLE,
                'callback' => [$this, 'getTimelines'],
                'permission_callback' => $canRead,
            ],
            [
                'methods' => WP_REST_Server::EDITABLE,
                'callback' => [$this, 'saveTimelines'],
                'permission_callback' => $canEdit,
            ],
        ]);
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function getTimelines(WP_REST_Request $request): WP_REST_Response
    {
        $postId = absint($request['id']);
        if (get_post($postId) === null) {
            return $this->ok(['error' => 'Post not found.'], 404);
        }
        if (!current_user_can('edit_post', $postId)) {
            return $this->ok(['error' => 'Forbidden.'], 403);
        }
        return $this->ok(['postId' => $postId, 'timelines' => $this->timelines->getForPost($postId)]);
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function saveTimelines(WP_REST_Request $request): WP_REST_Response
    {
        $postId = absint($request['id']);
        if (get_post($postId) === null) {
            return $this->ok(['error' => 'Post not found.'], 404);
        }
        if (!current_user_can('edit_post', $postId)) {
            return $this->ok(['error' => 'Forbidden.'], 403);
        }
        $body = $this->jsonBody($request);
        $list = isset($body['timelines']) && is_array($body['timelines']) ? array_values($body['timelines']) : [];
        return $this->ok(['saved' => $this->timelines->saveForPost($postId, $list), 'timelines' => $this->timelines->getForPost($postId)]);
    }
}
