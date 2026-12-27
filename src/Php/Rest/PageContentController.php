<?php
declare(strict_types=1);

namespace Ragnamok\Rest;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Core\CapabilityManager;
use Ragnamok\Storage\PageContentRepository;
use Ragnamok\Storage\SaveCoordinator;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

final class PageContentController extends BaseController
{
    public function __construct(
        private readonly PageContentRepository $contentRepository,
        private readonly SaveCoordinator $saveCoordinator,
    ) {
    }

    public function registerRoutes(): void
    {
        register_rest_route(self::NAMESPACE, '/pages/(?P<id>\d+)/content', [
            [
                'methods' => WP_REST_Server::READABLE,
                'callback' => [$this, 'getContent'],
                'permission_callback' => fn(): bool => CapabilityManager::currentUserCan(CapabilityManager::CAP_USE_BUILDER),
            ],
            [
                'methods' => WP_REST_Server::EDITABLE,
                'callback' => [$this, 'saveContent'],
                'permission_callback' => fn(): bool => CapabilityManager::currentUserCan(CapabilityManager::CAP_USE_BUILDER),
            ],
        ]);
    }

    /**
     * @param WP_REST_Request<array<string, mixed>> $request
     */
    public function getContent(WP_REST_Request $request): WP_REST_Response
    {
        $postId = absint($request['id']);
        $post = get_post($postId);
        if ($post === null) {
            return $this->ok(['error' => 'Post not found.'], 404);
        }
        if (!current_user_can('edit_post', $postId)) {
            return $this->ok(['error' => 'Forbidden.'], 403);
        }

        return $this->ok([
            'postId' => $postId,
            'title' => $post->post_title,
            'status' => $post->post_status,
            'elements' => $this->contentRepository->getElements($postId),
        ]);
    }

    /**
     * @param WP_REST_Request<array<string, mixed>> $request
     */
    public function saveContent(WP_REST_Request $request): WP_REST_Response
    {
        $postId = absint($request['id']);
        if (get_post($postId) === null) {
            return $this->ok(['error' => 'Post not found.'], 404);
        }
        if (!current_user_can('edit_post', $postId)) {
            return $this->ok(['error' => 'Forbidden.'], 403);
        }

        $body = $this->jsonBody($request);
        $rawElements = isset($body['elements']) && is_array($body['elements']) ? array_values($body['elements']) : [];
        $result = $this->saveCoordinator->savePageElements($postId, $rawElements);

        return $this->ok($result, $result['saved'] ? 200 : 422);
    }
}
