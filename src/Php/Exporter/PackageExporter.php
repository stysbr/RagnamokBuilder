<?php
declare(strict_types=1);

namespace Ragnamox\Exporter;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Components\ComponentRepository;
use Ragnamox\Core\ThemeKernel;
use Ragnamox\Motion\TimelineRepository;
use Ragnamox\Storage\PageContentRepository;
use Ragnamox\Styling\BreakpointRegistry;
use Ragnamox\Styling\ColorPaletteRepository;
use Ragnamox\Styling\CssVariableManager;
use Ragnamox\Styling\CustomFontStore;
use Ragnamox\Styling\GlobalClassRepository;
use Ragnamox\Styling\ThemeStyleEngine;
use Ragnamox\Templates\TemplatePostType;

final class PackageExporter
{
    public function __construct(
        private readonly PageContentRepository $contentRepository,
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
     * Export full Ragnamox site design system, components, and selected pages as a portable JSON package.
     *
     * @param list<int> $pageIds
     * @return array<string, mixed>
     */
    public function exportPackage(array $pageIds = []): array
    {
        $timelinesRepo = ThemeKernel::boot()->container()->get(TimelineRepository::class);
        if ($pageIds === []) {
            $publicTypes = function_exists('get_post_types') ? array_values(get_post_types(['public' => true], 'names')) : ['page', 'post'];
            $scanTypes = array_values(array_unique(array_merge($publicTypes, [TemplatePostType::POST_TYPE])));
            $found = get_posts([
                'post_type' => $scanTypes,
                'post_status' => ['publish', 'draft'],
                'posts_per_page' => -1,
                'no_found_rows' => true,
                'update_post_term_cache' => false,
                'fields' => 'ids',
                'meta_key' => '_ragnamox_page_content',
            ]);
            $pageIds = array_map('intval', is_array($found) ? $found : []);
        }

        $pages = [];
        foreach ($pageIds as $postId) {
            $post = get_post($postId);
            if ($post === null) {
                continue;
            }
            $entry = [
                'id' => (int) $post->ID,
                'title' => $post->post_title,
                'slug' => $post->post_name,
                'post_type' => $post->post_type,
                'elements' => $this->contentRepository->getElements((int) $post->ID),
                'timelines' => $timelinesRepo->getForPost((int) $post->ID),
            ];
            if ($post->post_type === TemplatePostType::POST_TYPE) {
                $entry['template_type'] = (string) get_post_meta($post->ID, TemplatePostType::META_TYPE, true);
                $rawConds = get_post_meta($post->ID, TemplatePostType::META_CONDITIONS, true);
                $entry['template_conditions'] = is_string($rawConds) ? json_decode($rawConds, true) : $rawConds;
            }
            $pages[] = $entry;
        }

        return [
            'format' => 'ragnamox-package',
            'schema_version' => 1,
            'exported_at' => gmdate('c'),
            'styles' => [
                'breakpoints' => $this->breakpoints->getAll(),
                'variables' => $this->variables->getAll(),
                'palettes' => $this->palettes->getAll(),
                'globalClasses' => $this->globalClasses->getAll(),
                'themeStyles' => $this->themeStyles->getAll(),
                'fonts' => $this->fonts->getAll(),
            ],
            'components' => $this->components->getAll(),
            'pages' => $pages,
        ];
    }
}
