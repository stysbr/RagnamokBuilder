<?php
declare(strict_types=1);

namespace Ragnamox\Mcp\Tools;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Abilities\PageAbilities;
use Ragnamox\Elements\ElementRegistry;
use Ragnamox\Rendering\PageRenderer;

final class PageTools
{
    public function __construct(
        private readonly PageAbilities $pageAbilities,
        private readonly ElementRegistry $elementRegistry,
        private readonly PageRenderer $pageRenderer,
    ) {
    }

    /**
     * @return array<string, array{description: string, inputSchema: array<string, mixed>, handler: callable(array<string, mixed>): mixed}>
     */
    public function definitions(): array
    {
        return [
            'list_pages' => [
                'description' => 'List WordPress pages/posts with Ragnamox element counts.',
                'inputSchema' => ['type' => 'object', 'properties' => ['post_type' => ['type' => 'string'], 'limit' => ['type' => 'integer']]],
                'handler' => fn(array $a): mixed => $this->pageAbilities->listPages(
                    isset($a['post_type']) && is_string($a['post_type']) ? $a['post_type'] : 'page',
                    isset($a['limit']) && is_numeric($a['limit']) ? (int) $a['limit'] : 50,
                ),
            ],
            'create_page' => [
                'description' => 'Create a new WordPress page/post and optionally insert initial Ragnamox elements. Always call get_elements_schema, get_global_styles, and list_components first. Prefer native Ragnamox widgets, native _-prefixed style keys (_padding, _color, _backgroundColor, etc.), CSS variables (var(--...)), global classes, and existing components. Put any custom CSS in _cssCustom so it stays visible in the Inspector Custom CSS panel; only use code/custom-html when no native widget exists.',
                'inputSchema' => [
                    'type' => 'object',
                    'required' => ['title'],
                    'properties' => [
                        'title' => ['type' => 'string'],
                        'post_type' => ['type' => 'string', 'default' => 'page'],
                        'status' => ['type' => 'string', 'default' => 'draft'],
                        'elements' => ['type' => 'array', 'items' => ['type' => 'object']],
                    ],
                ],
                'handler' => function (array $a): mixed {
                    $allowedPostTypes = ['page', 'post'];
                    $allowedStatuses = ['draft', 'publish', 'pending', 'private'];
                    $requestedType = isset($a['post_type']) && is_string($a['post_type']) ? sanitize_key($a['post_type']) : 'page';
                    $requestedStatus = isset($a['status']) && is_string($a['status']) ? sanitize_key($a['status']) : 'draft';
                    $postType = in_array($requestedType, $allowedPostTypes, true) ? $requestedType : 'page';
                    $postStatus = in_array($requestedStatus, $allowedStatuses, true) ? $requestedStatus : 'draft';

                    $id = wp_insert_post([
                        'post_title' => sanitize_text_field((string) ($a['title'] ?? 'Untitled')),
                        'post_type' => $postType,
                        'post_status' => $postStatus,
                    ], true);
                    if (is_wp_error($id)) {
                        return ['created' => false, 'error' => $id->get_error_message()];
                    }
                    $elements = isset($a['elements']) && is_array($a['elements']) ? array_values($a['elements']) : [];
                    if ($elements !== []) {
                        $this->pageAbilities->insertElements((int) $id, $elements);
                    }
                    return ['created' => true, 'post_id' => (int) $id, 'permalink' => get_permalink((int) $id)];
                },
            ],
            'get_page_tree' => [
                'description' => 'Fetch the normalized Ragnamox element tree for a page/post ID. Set compact=true to omit heavy HTML/CSS and save ~75% tokens.',
                'inputSchema' => [
                    'type' => 'object',
                    'required' => ['post_id'],
                    'properties' => [
                        'post_id' => ['type' => 'integer'],
                        'compact' => ['type' => 'boolean', 'default' => false],
                    ],
                ],
                'handler' => function (array $a): mixed {
                    $tree = $this->pageAbilities->getPageTree((int) ($a['post_id'] ?? 0));
                    if (!empty($a['compact']) && isset($tree['elements']) && is_array($tree['elements'])) {
                        $tree['elements'] = array_map(static fn(array $el): array => [
                            'id' => $el['id'] ?? '',
                            'name' => $el['name'] ?? '',
                            'parent' => $el['parent'] ?? '0',
                            'label' => $el['label'] ?? '',
                            'classes' => $el['settings']['_cssClasses'] ?? '',
                        ], $tree['elements']);
                    }
                    return $tree;
                },
            ],
            'get_element' => [
                'description' => 'Fetch a single element by unique ID (saves ~85% tokens vs get_page_tree).',
                'inputSchema' => [
                    'type' => 'object',
                    'required' => ['post_id', 'element_id'],
                    'properties' => [
                        'post_id' => ['type' => 'integer'],
                        'element_id' => ['type' => 'string'],
                    ],
                ],
                'handler' => fn(array $a): mixed => $this->pageAbilities->getElement(
                    (int) ($a['post_id'] ?? 0),
                    isset($a['element_id']) && is_string($a['element_id']) ? $a['element_id'] : '',
                ),
            ],
            'get_rendered_html' => [
                'description' => 'Render and return the final HTML output of a Ragnamox page for verification.',
                'inputSchema' => ['type' => 'object', 'required' => ['post_id'], 'properties' => ['post_id' => ['type' => 'integer']]],
                'handler' => fn(array $a): mixed => ['post_id' => (int) ($a['post_id'] ?? 0), 'html' => $this->pageRenderer->renderPost((int) ($a['post_id'] ?? 0))],
            ],
            'get_elements_schema' => [
                'description' => 'Return available essential elements, controls, and nesting metadata.',
                'inputSchema' => ['type' => 'object', 'properties' => (object) []],
                'handler' => fn(): mixed => ['elements' => $this->elementRegistry->schemas()],
            ],
            'insert_elements' => [
                'description' => 'Insert one or more Ragnamox elements into a page. Always prefer native Ragnamox widgets from get_elements_schema and native _-prefixed style keys (_padding, _margin, _color, etc.) so every value appears in the Inspector panel. Reuse variables/classes from get_global_styles and components from list_components. Write any custom CSS into _cssCustom (never unmapped keys) so it appears in the Custom CSS panel. Use code or custom-html ONLY when no native widget exists.',
                'inputSchema' => [
                    'type' => 'object',
                    'required' => ['post_id', 'elements'],
                    'properties' => [
                        'post_id' => ['type' => 'integer'],
                        'parent_id' => ['type' => 'string', 'default' => '0'],
                        'elements' => ['type' => 'array', 'items' => ['type' => 'object']],
                    ],
                ],
                'handler' => fn(array $a): mixed => $this->pageAbilities->insertElements(
                    (int) ($a['post_id'] ?? 0),
                    isset($a['elements']) && is_array($a['elements']) ? array_values($a['elements']) : [],
                    isset($a['parent_id']) && is_string($a['parent_id']) ? $a['parent_id'] : '0',
                ),
            ],
            'update_element' => [
                'description' => 'Update label or settings of an existing element by its unique ID (e.g. rgmx_a1b2c3).',
                'inputSchema' => [
                    'type' => 'object',
                    'required' => ['post_id', 'element_id', 'patch'],
                    'properties' => ['post_id' => ['type' => 'integer'], 'element_id' => ['type' => 'string'], 'patch' => ['type' => 'object']],
                ],
                'handler' => fn(array $a): mixed => $this->pageAbilities->updateElement(
                    (int) ($a['post_id'] ?? 0),
                    isset($a['element_id']) && is_string($a['element_id']) ? $a['element_id'] : '',
                    isset($a['patch']) && is_array($a['patch']) ? $a['patch'] : [],
                ),
            ],
            'delete_element' => [
                'description' => 'Delete an element and its subtree by unique element ID.',
                'inputSchema' => ['type' => 'object', 'required' => ['post_id', 'element_id'], 'properties' => ['post_id' => ['type' => 'integer'], 'element_id' => ['type' => 'string']]],
                'handler' => fn(array $a): mixed => $this->pageAbilities->deleteElement((int) ($a['post_id'] ?? 0), (string) ($a['element_id'] ?? '')),
            ],
            'move_element' => [
                'description' => 'Move an element to a new parent and optional child position.',
                'inputSchema' => [
                    'type' => 'object',
                    'required' => ['post_id', 'element_id', 'new_parent_id'],
                    'properties' => ['post_id' => ['type' => 'integer'], 'element_id' => ['type' => 'string'], 'new_parent_id' => ['type' => 'string'], 'position' => ['type' => 'integer']],
                ],
                'handler' => fn(array $a): mixed => $this->pageAbilities->moveElement(
                    (int) ($a['post_id'] ?? 0),
                    (string) ($a['element_id'] ?? ''),
                    (string) ($a['new_parent_id'] ?? '0'),
                    isset($a['position']) && is_numeric($a['position']) ? (int) $a['position'] : -1,
                ),
            ],
            'validate_page_tree' => [
                'description' => 'Validate a Ragnamox element array against schema & parent-link rules without saving.',
                'inputSchema' => ['type' => 'object', 'required' => ['elements'], 'properties' => ['elements' => ['type' => 'array', 'items' => ['type' => 'object']]]],
                'handler' => fn(array $a): mixed => $this->pageAbilities->validateTree(isset($a['elements']) && is_array($a['elements']) ? array_values($a['elements']) : []),
            ],
        ];
    }
}
