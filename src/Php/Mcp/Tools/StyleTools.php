<?php
declare(strict_types=1);

namespace Ragnamok\Mcp\Tools;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Abilities\StyleAbilities;
use Ragnamok\Styling\ColorPaletteRepository;

final class StyleTools
{
    public function __construct(
        private readonly StyleAbilities $styleAbilities,
        private readonly ColorPaletteRepository $palettes,
    ) {
    }

    /**
     * @return array<string, array{description: string, inputSchema: array<string, mixed>, handler: callable(array<string, mixed>): mixed}>
     */
    public function definitions(): array
    {
        return [
            'get_global_styles' => [
                'description' => 'Get all global styles: breakpoints, CSS variables, color palettes, global classes, theme styles, and fonts.',
                'inputSchema' => ['type' => 'object', 'properties' => (object) []],
                'handler' => fn(): mixed => $this->styleAbilities->getGlobalStyles(),
            ],
            'upsert_css_variable' => [
                'description' => 'Create or update a global CSS variable / design token (e.g. --primary, --space-m).',
                'inputSchema' => [
                    'type' => 'object',
                    'required' => ['name', 'value'],
                    'properties' => ['name' => ['type' => 'string'], 'value' => ['type' => 'string'], 'category' => ['type' => 'string']],
                ],
                'handler' => fn(array $a): mixed => $this->styleAbilities->upsertCssVariable(
                    (string) ($a['name'] ?? ''),
                    (string) ($a['value'] ?? ''),
                    isset($a['category']) && is_string($a['category']) ? $a['category'] : 'general',
                ),
            ],
            'rename_css_variable' => [
                'description' => 'Rename a CSS variable and propagate var(--old) references across classes and theme styles.',
                'inputSchema' => ['type' => 'object', 'required' => ['old_name', 'new_name'], 'properties' => ['old_name' => ['type' => 'string'], 'new_name' => ['type' => 'string']]],
                'handler' => fn(array $a): mixed => $this->styleAbilities->renameCssVariable((string) ($a['old_name'] ?? ''), (string) ($a['new_name'] ?? '')),
            ],
            'upsert_global_class' => [
                'description' => 'Create or update a reusable global CSS class with responsive & pseudo-class settings.',
                'inputSchema' => [
                    'type' => 'object',
                    'required' => ['name', 'settings'],
                    'properties' => ['name' => ['type' => 'string'], 'settings' => ['type' => 'object'], 'category' => ['type' => 'string'], 'locked' => ['type' => 'boolean']],
                ],
                'handler' => fn(array $a): mixed => $this->styleAbilities->upsertGlobalClass(
                    (string) ($a['name'] ?? ''),
                    isset($a['settings']) && is_array($a['settings']) ? $a['settings'] : [],
                    isset($a['category']) && is_string($a['category']) ? $a['category'] : 'general',
                    !empty($a['locked']),
                ),
            ],
            'update_theme_styles' => [
                'description' => 'Update global Theme Styles (body, headings, links, container, section, button).',
                'inputSchema' => ['type' => 'object', 'required' => ['theme_styles'], 'properties' => ['theme_styles' => ['type' => 'object']]],
                'handler' => fn(array $a): mixed => $this->styleAbilities->updateThemeStyles(
                    isset($a['theme_styles']) && is_array($a['theme_styles']) ? $a['theme_styles'] : [],
                ),
            ],
            'save_color_palettes' => [
                'description' => 'Save global color palettes.',
                'inputSchema' => ['type' => 'object', 'required' => ['palettes'], 'properties' => ['palettes' => ['type' => 'array', 'items' => ['type' => 'object']]]],
                'handler' => function (array $a): mixed {
                    $palettes = isset($a['palettes']) && is_array($a['palettes']) ? array_values($a['palettes']) : [];
                    $saved = $this->palettes->save($palettes);
                    do_action('ragnamok_global_styles_updated');
                    return ['saved' => $saved, 'palettes' => $this->palettes->getAll()];
                },
            ],
            'compile_preview_css' => [
                'description' => 'Compile full CSS (@layer ragnamok) for a given element array.',
                'inputSchema' => ['type' => 'object', 'properties' => ['elements' => ['type' => 'array', 'items' => ['type' => 'object']]]],
                'handler' => fn(array $a): mixed => ['css' => $this->styleAbilities->compilePreviewCss(
                    isset($a['elements']) && is_array($a['elements']) ? array_values($a['elements']) : [],
                )],
            ],
        ];
    }
}
