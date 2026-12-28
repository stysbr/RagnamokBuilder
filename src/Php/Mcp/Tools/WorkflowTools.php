<?php
declare(strict_types=1);

namespace Ragnamox\Mcp\Tools;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Abilities\TemplateAbilities;
use Ragnamox\Components\ComponentRepository;
use Ragnamox\Core\ThemeKernel;
use Ragnamox\Exporter\PackageExporter;
use Ragnamox\Exporter\StandaloneThemeCompiler;
use Ragnamox\Motion\TimelineRepository;
use Ragnamox\Storage\SaveCoordinator;

final class WorkflowTools
{
    public function __construct(
        private readonly ComponentRepository $components,
        private readonly TemplateAbilities $templates,
        private readonly TimelineRepository $timelines,
        private readonly PackageExporter $packageExporter,
        private readonly StandaloneThemeCompiler $themeCompiler,
    ) {
    }

    /**
     * @return array<string, array{description: string, inputSchema: array<string, mixed>, handler: callable(array<string, mixed>): mixed}>
     */
    public function definitions(): array
    {
        return [
            'list_components' => [
                'description' => 'List all reusable Ragnamox components.',
                'inputSchema' => ['type' => 'object', 'properties' => (object) []],
                'handler' => fn(): mixed => ['components' => $this->components->getAll()],
            ],
            'upsert_component' => [
                'description' => 'Create or update a reusable component with elements and property definitions.',
                'inputSchema' => ['type' => 'object', 'required' => ['component'], 'properties' => ['component' => ['type' => 'object']]],
                'handler' => function (array $a): mixed {
                    $raw = isset($a['component']) && is_array($a['component']) ? $a['component'] : [];
                    if (!isset($raw['name']) || !is_string($raw['name']) || trim($raw['name']) === '') {
                        return ['saved' => false, 'error' => 'Component name is required.'];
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
                            return ['saved' => false, 'error' => 'Invalid component elements.', 'errors' => $prepared['errors']];
                        }
                        $elements = $prepared['elements'];
                    }
                    return $this->components->upsert([
                        'id' => $id,
                        'name' => sanitize_text_field($raw['name']),
                        'category' => isset($raw['category']) && is_string($raw['category']) ? sanitize_key($raw['category']) : 'general',
                        'elements' => $elements,
                        'properties' => isset($raw['properties']) && is_array($raw['properties']) ? array_values($raw['properties']) : [],
                    ]);
                },
            ],
            'delete_component' => [
                'description' => 'Delete a reusable component by ID.',
                'inputSchema' => ['type' => 'object', 'required' => ['id'], 'properties' => ['id' => ['type' => 'string']]],
                'handler' => fn(array $a): mixed => ['deleted' => $this->components->delete((string) ($a['id'] ?? ''))],
            ],
            'list_templates' => [
                'description' => 'List Ragnamox templates (header, footer, single, archive, woocommerce, etc.).',
                'inputSchema' => ['type' => 'object', 'properties' => ['template_type' => ['type' => 'string']]],
                'handler' => fn(array $a): mixed => [
                    'templates' => $this->templates->listTemplates(isset($a['template_type']) && is_string($a['template_type']) ? $a['template_type'] : null),
                ],
            ],
            'upsert_template' => [
                'description' => 'Create or update a Ragnamox site template with conditions and elements.',
                'inputSchema' => [
                    'type' => 'object',
                    'required' => ['title', 'template_type'],
                    'properties' => [
                        'post_id' => ['type' => 'integer'],
                        'title' => ['type' => 'string'],
                        'template_type' => ['type' => 'string'],
                        'elements' => ['type' => 'array', 'items' => ['type' => 'object']],
                        'conditions' => ['type' => 'array', 'items' => ['type' => 'object']],
                    ],
                ],
                'handler' => fn(array $a): mixed => $this->templates->upsertTemplate(
                    (string) ($a['title'] ?? 'Template'),
                    (string) ($a['template_type'] ?? 'section'),
                    isset($a['elements']) && is_array($a['elements']) ? array_values($a['elements']) : [],
                    isset($a['conditions']) && is_array($a['conditions']) ? array_values($a['conditions']) : [],
                    isset($a['post_id']) && is_numeric($a['post_id']) ? (int) $a['post_id'] : 0,
                ),
            ],
            'get_page_timelines' => [
                'description' => 'Get GSAP motion timelines for a page.',
                'inputSchema' => ['type' => 'object', 'required' => ['post_id'], 'properties' => ['post_id' => ['type' => 'integer']]],
                'handler' => fn(array $a): mixed => ['timelines' => $this->timelines->getForPost((int) ($a['post_id'] ?? 0))],
            ],
            'save_page_timelines' => [
                'description' => 'Save GSAP motion timelines (with ScrollTrigger config) for a page.',
                'inputSchema' => [
                    'type' => 'object',
                    'required' => ['post_id', 'timelines'],
                    'properties' => ['post_id' => ['type' => 'integer'], 'timelines' => ['type' => 'array', 'items' => ['type' => 'object']]],
                ],
                'handler' => fn(array $a): mixed => [
                    'saved' => $this->timelines->saveForPost(
                        (int) ($a['post_id'] ?? 0),
                        isset($a['timelines']) && is_array($a['timelines']) ? array_values($a['timelines']) : [],
                    ),
                ],
            ],
            'export_package' => [
                'description' => 'Export global styles, components, and specified pages as a portable Ragnamox JSON package.',
                'inputSchema' => ['type' => 'object', 'properties' => ['page_ids' => ['type' => 'array', 'items' => ['type' => 'integer']]]],
                'handler' => fn(array $a): mixed => $this->packageExporter->exportPackage(
                    array_map('intval', isset($a['page_ids']) && is_array($a['page_ids']) ? $a['page_ids'] : []),
                ),
            ],
            'export_standalone_theme' => [
                'description' => 'Compile pages into a standalone production WordPress theme ZIP without editor/MCP bloat.',
                'inputSchema' => [
                    'type' => 'object',
                    'required' => ['name', 'slug', 'page_ids'],
                    'properties' => [
                        'name' => ['type' => 'string'],
                        'slug' => ['type' => 'string'],
                        'author' => ['type' => 'string'],
                        'version' => ['type' => 'string'],
                        'page_ids' => ['type' => 'array', 'items' => ['type' => 'integer']],
                    ],
                ],
                'handler' => fn(array $a): mixed => $this->themeCompiler->buildZip(
                    [
                        'name' => (string) ($a['name'] ?? 'Ragnamox Export'),
                        'slug' => (string) ($a['slug'] ?? 'ragnamox-export'),
                        'author' => isset($a['author']) && is_string($a['author']) ? $a['author'] : 'Ragnamox Builder',
                        'version' => isset($a['version']) && is_string($a['version']) ? $a['version'] : '1.0.0',
                    ],
                    array_map('intval', isset($a['page_ids']) && is_array($a['page_ids']) ? $a['page_ids'] : []),
                ),
            ],
        ];
    }
}
