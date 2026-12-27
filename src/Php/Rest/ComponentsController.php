<?php
declare(strict_types=1);

namespace Ragnamok\Rest;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Components\ComponentRepository;
use Ragnamok\Core\CapabilityManager;
use Ragnamok\Core\ThemeKernel;
use Ragnamok\Storage\SaveCoordinator;
use WP_REST_Request;
use WP_REST_Response;

final class ComponentsController extends BaseController
{
    public function __construct(
        private readonly ComponentRepository $components,
    ) {
    }

    public function registerRoutes(): void
    {
        register_rest_route(self::NAMESPACE, '/components', [
            [
                'methods' => 'GET',
                'callback' => [$this, 'listAll'],
                'permission_callback' => fn(): bool => CapabilityManager::currentUserCan(CapabilityManager::CAP_USE_BUILDER),
            ],
            [
                'methods' => 'POST',
                'callback' => [$this, 'upsert'],
                'permission_callback' => fn(): bool => CapabilityManager::canMutateStructure(CapabilityManager::CAP_USE_BUILDER),
            ],
        ]);

        register_rest_route(self::NAMESPACE, '/components/(?P<id>[a-zA-Z0-9_-]+)', [
            [
                'methods' => 'DELETE',
                'callback' => [$this, 'delete'],
                'permission_callback' => fn(): bool => CapabilityManager::canMutateStructure(CapabilityManager::CAP_USE_BUILDER),
            ],
        ]);
    }

    public function listAll(): WP_REST_Response
    {
        return $this->ok(['components' => $this->components->getAll()]);
    }

    /**
     * @param WP_REST_Request<array<string, mixed>> $request
     */
    public function upsert(WP_REST_Request $request): WP_REST_Response
    {
        $body = $this->jsonBody($request);
        $raw = isset($body['component']) && is_array($body['component']) ? $body['component'] : $body;
        if (!isset($raw['name']) || !is_string($raw['name']) || trim($raw['name']) === '') {
            return $this->ok(['saved' => false, 'message' => 'Component name is required.'], 422);
        }

        $id = isset($raw['id']) && is_string($raw['id']) ? sanitize_key($raw['id']) : '';
        $existing = $id !== '' ? $this->components->find($id) : null;
        $existingElements = ($existing !== null && isset($existing['elements']) && is_array($existing['elements']))
            ? array_values($existing['elements'])
            : [];

        $elements = isset($raw['elements']) && is_array($raw['elements']) ? array_values($raw['elements']) : [];
        if ($elements !== []) {
            $prepared = ThemeKernel::boot()->container()->get(SaveCoordinator::class)->prepareComponentElements($elements, $existingElements);
            if (!$prepared['ok']) {
                return $this->ok(['saved' => false, 'message' => 'Invalid component elements.', 'errors' => $prepared['errors']], 422);
            }
            $elements = $prepared['elements'];
        }

        $component = [
            'id' => $id,
            'name' => sanitize_text_field($raw['name']),
            'category' => isset($raw['category']) && is_string($raw['category']) ? sanitize_key($raw['category']) : 'general',
            'elements' => $elements,
            'properties' => isset($raw['properties']) && is_array($raw['properties']) ? array_values($raw['properties']) : [],
        ];

        $result = $this->components->upsert($component);
        do_action('ragnamok_global_styles_updated');
        return $this->ok($result);
    }

    /**
     * @param WP_REST_Request<array<string, mixed>> $request
     */
    public function delete(WP_REST_Request $request): WP_REST_Response
    {
        $id = sanitize_key((string) $request->get_param('id'));
        $deleted = $id !== '' && $this->components->delete($id);
        if ($deleted) {
            do_action('ragnamok_global_styles_updated');
        }
        return $this->ok(['deleted' => $deleted, 'id' => $id]);
    }
}
