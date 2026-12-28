<?php
declare(strict_types=1);

namespace Ragnamox\Abilities;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Styling\BreakpointRegistry;
use Ragnamox\Styling\ColorPaletteRepository;
use Ragnamox\Styling\CssVariableManager;
use Ragnamox\Styling\CustomFontStore;
use Ragnamox\Styling\GlobalClassRepository;
use Ragnamox\Styling\ResponsiveCssCompiler;
use Ragnamox\Styling\ThemeStyleEngine;
use Ragnamox\Styling\VariableRenamePropagator;

final class StyleAbilities
{
    public function __construct(
        private readonly BreakpointRegistry $breakpoints,
        private readonly CssVariableManager $variables,
        private readonly ColorPaletteRepository $palettes,
        private readonly GlobalClassRepository $globalClasses,
        private readonly ThemeStyleEngine $themeStyles,
        private readonly CustomFontStore $fonts,
        private readonly ResponsiveCssCompiler $compiler,
        private readonly VariableRenamePropagator $renamer,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function getGlobalStyles(): array
    {
        return [
            'breakpoints' => $this->breakpoints->getAll(),
            'variables' => $this->variables->getAll(),
            'palettes' => $this->palettes->getAll(),
            'globalClasses' => $this->globalClasses->getAll(),
            'themeStyles' => $this->themeStyles->getAll(),
            'fonts' => $this->fonts->getAll(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function upsertCssVariable(string $name, string $value, string $category = 'general'): array
    {
        $res = $this->variables->upsert($name, $value, $category);
        do_action('ragnamox_global_styles_updated');
        return $res;
    }

    /**
     * @return array<string, mixed>
     */
    public function renameCssVariable(string $oldName, string $newName): array
    {
        $res = $this->renamer->rename($oldName, $newName);
        do_action('ragnamox_global_styles_updated');
        return $res;
    }

    /**
     * @param array<string, mixed> $settings
     * @return array<string, mixed>
     */
    public function upsertGlobalClass(string $name, array $settings, string $category = 'general', bool $locked = false): array
    {
        $res = $this->globalClasses->upsert($name, $settings, $category, $locked);
        do_action('ragnamox_global_styles_updated');
        return $res;
    }

    /**
     * @param array<string, mixed> $styles
     * @return array<string, mixed>
     */
    public function updateThemeStyles(array $styles): array
    {
        $saved = $this->themeStyles->save($styles);
        do_action('ragnamox_global_styles_updated');
        return ['saved' => $saved, 'themeStyles' => $this->themeStyles->getAll()];
    }

    /**
     * @param list<array<string, mixed>> $fonts
     * @return array<string, mixed>
     */
    public function saveFonts(array $fonts): array
    {
        $saved = $this->fonts->save($fonts);
        do_action('ragnamox_global_styles_updated');
        return ['saved' => $saved, 'fonts' => $this->fonts->getAll()];
    }

    /**
     * @param list<array<string, mixed>> $elements
     */
    public function compilePreviewCss(array $elements = []): string
    {
        return $this->compiler->compilePage($elements, true);
    }
}
