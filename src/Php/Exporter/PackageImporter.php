<?php
declare(strict_types=1);

namespace Ragnamox\Exporter;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Components\ComponentRepository;
use Ragnamox\Core\ThemeKernel;
use Ragnamox\Motion\TimelineRepository;
use Ragnamox\Storage\SaveCoordinator;
use Ragnamox\Styling\BreakpointRegistry;
use Ragnamox\Styling\ColorPaletteRepository;
use Ragnamox\Styling\CssVariableManager;
use Ragnamox\Styling\CustomFontStore;
use Ragnamox\Styling\GlobalClassRepository;
use Ragnamox\Styling\ThemeStyleEngine;
use Ragnamox\Templates\TemplatePostType;

final class PackageImporter
{
    public function __construct(
        private readonly SaveCoordinator $saveCoordinator,
        private readonly BreakpointRegistry $breakpoints,
        private readonly CssVariableManager $variables,
        private readonly ColorPaletteRepository $palettes,
        private readonly GlobalClassRepository $globalClasses,
        private readonly ThemeStyleEngine $themeStyles,
        private readonly CustomFontStore $fonts,
        private readonly ComponentRepository $components,
    ) {
    }

    /**
     * @param array<string, mixed> $package
     * @return array{imported: bool, pages_created: int, components_imported: int}
     */
    public function importPackage(array $package): array
    {
        if (($package['format'] ?? '') !== 'ragnamox-package') {
            return ['imported' => false, 'pages_created' => 0, 'components_imported' => 0];
        }

        $stylesImported = false;
        if (isset($package['styles']) && is_array($package['styles'])) {
            $s = $package['styles'];
            if (isset($s['breakpoints']) && is_array($s['breakpoints'])) $this->breakpoints->save(array_values($s['breakpoints']));
            if (isset($s['variables']) && is_array($s['variables'])) $this->variables->save(array_values($s['variables']));
            if (isset($s['palettes']) && is_array($s['palettes'])) $this->palettes->save(array_values($s['palettes']));
            if (isset($s['globalClasses']) && is_array($s['globalClasses'])) $this->globalClasses->save(array_values($s['globalClasses']));
            if (isset($s['themeStyles']) && is_array($s['themeStyles'])) $this->themeStyles->save($s['themeStyles']);
            if (isset($s['fonts']) && is_array($s['fonts'])) $this->fonts->save(array_values($s['fonts']));
            $stylesImported = true;
        }

        $compCount = 0;
        if (isset($package['components']) && is_array($package['components'])) {
            foreach ($package['components'] as $component) {
                if (!is_array($component) || !isset($component['name']) || !is_string($component['name']) || trim($component['name']) === '') {
                    continue;
                }
                $id = isset($component['id']) && is_string($component['id']) ? sanitize_key($component['id']) : '';
                $existing = $id !== '' ? $this->components->find($id) : null;
                $existingElements = ($existing !== null && isset($existing['elements']) && is_array($existing['elements']))
                    ? array_values($existing['elements'])
                    : [];
                $rawElements = isset($component['elements']) && is_array($component['elements']) ? array_values($component['elements']) : [];
                $prepared = $this->saveCoordinator->prepareComponentElements($rawElements, $existingElements);
                if (!$prepared['ok']) {
                    continue;
                }
                $this->components->upsert([
                    'id' => $id,
                    'name' => sanitize_text_field($component['name']),
                    'category' => isset($component['category']) && is_string($component['category']) ? sanitize_key($component['category']) : 'general',
                    'elements' => $prepared['elements'],
                    'properties' => isset($component['properties']) && is_array($component['properties']) ? array_values($component['properties']) : [],
                ]);
                $compCount++;
            }
        }

        $timelinesRepo = ThemeKernel::boot()->container()->get(TimelineRepository::class);
        $allowedPostTypes = ['page', 'post', TemplatePostType::POST_TYPE];
        $pageCount = 0;
        if (isset($package['pages']) && is_array($package['pages'])) {
            foreach ($package['pages'] as $page) {
                if (!is_array($page)) continue;
                $requestedType = isset($page['post_type']) && is_string($page['post_type']) ? sanitize_key($page['post_type']) : 'page';
                $postType = in_array($requestedType, $allowedPostTypes, true) ? $requestedType : 'page';
                $newId = wp_insert_post([
                    'post_title' => sanitize_text_field((string) ($page['title'] ?? 'Imported Page')),
                    'post_type' => $postType,
                    'post_status' => 'draft',
                ]);
                if (is_int($newId) && $newId > 0) {
                    if (isset($page['elements']) && is_array($page['elements'])) {
                        $this->saveCoordinator->savePageElements($newId, array_values($page['elements']));
                    }
                    if (isset($page['timelines']) && is_array($page['timelines'])) {
                        $timelinesRepo->saveForPost($newId, array_values($page['timelines']));
                    }
                    if ($postType === TemplatePostType::POST_TYPE) {
                        if (isset($page['template_type']) && is_string($page['template_type'])) {
                            update_post_meta($newId, TemplatePostType::META_TYPE, sanitize_key($page['template_type']));
                        }
                        if (isset($page['template_conditions']) && is_array($page['template_conditions'])) {
                            update_post_meta($newId, TemplatePostType::META_CONDITIONS, wp_slash(wp_json_encode($page['template_conditions'])));
                        }
                    }
                    $pageCount++;
                }
            }
        }

        if ($stylesImported) {
            do_action('ragnamox_global_styles_updated');
        }

        return ['imported' => true, 'pages_created' => $pageCount, 'components_imported' => $compCount];
    }
}
