<?php
declare(strict_types=1);

namespace Ragnamox\Styling;


if (!defined('ABSPATH')) {
    exit;
}
final class ResponsiveCssCompiler
{
    public function __construct(
        private readonly CssRuleBuilder $ruleBuilder,
        private readonly BreakpointRegistry $breakpoints,
        private readonly CssVariableManager $variables,
        private readonly GlobalClassRepository $globalClasses,
        private readonly ThemeStyleEngine $themeStyles,
    ) {
    }

    /**
     * Compile full stylesheet for a page (variables + theme styles + global classes + element ID rules).
     *
     * @param list<array<string, mixed>> $elements
     */
    public function compilePage(array $elements, bool $useCascadeLayers = true): string
    {
        $parts = array_filter([
            $this->variables->compileRootCss(),
            $this->themeStyles->compileCss(),
            $this->compileGlobalClasses(),
            $this->compileElements($elements),
        ], static fn(string $chunk): bool => trim($chunk) !== '');

        $css = implode("\n\n", $parts);
        if ($css === '') {
            return '';
        }

        $css = CssRuleBuilder::stripStyleCloseTags($css);

        return $useCascadeLayers ? "@layer ragnamox-base, ragnamox;\n@layer ragnamox {\n" . $css . "\n}" : $css;
    }

    public function compileGlobalClasses(): string
    {
        $chunks = [];
        foreach ($this->globalClasses->getAll() as $cls) {
            if (!isset($cls['name'], $cls['settings']) || !is_string($cls['name']) || !is_array($cls['settings'])) {
                continue;
            }
            $className = sanitize_html_class(ltrim(trim($cls['name']), '.'));
            if ($className === '') {
                continue;
            }
            $rule = $this->compileResponsiveRule('.' . $className, $cls['settings']);
            if ($rule !== '') {
                $chunks[] = $rule;
            }
        }

        return implode("\n\n", $chunks);
    }

    /**
     * @param list<array<string, mixed>> $elements
     */
    public function compileElements(array $elements): string
    {
        $chunks = [];
        foreach ($elements as $el) {
            if (!is_array($el) || empty($el['id']) || !is_string($el['id'])) {
                continue;
            }
            $safeId = preg_replace('/[^a-zA-Z0-9_-]/', '', $el['id']) ?? '';
            if ($safeId === '') {
                continue;
            }
            $settings = isset($el['settings']) && is_array($el['settings']) ? $el['settings'] : [];
            $cssId = isset($settings['_cssId']) && is_string($settings['_cssId']) ? trim($settings['_cssId']) : '';
            $useDataId = $cssId !== '' || !empty($settings['_useDataIdSelector']) || !empty($settings['_hasLoop']);
            $selector = $useDataId ? '[data-rgmx-id="' . $safeId . '"]' : '#' . $safeId;
            $rule = $this->compileResponsiveRule($selector, $settings);
            if ($rule !== '') {
                $chunks[] = $rule;
            }
        }

        return implode("\n\n", $chunks);
    }

    /**
     * @param array<string, mixed> $settings
     */
    private function compileResponsiveRule(string $selector, array $settings): string
    {
        $chunks = [];
        $base = $this->ruleBuilder->buildRule($selector, $settings);
        if ($base !== '') {
            $chunks[] = $base;
        }

        // Pseudo-class rules stored under _pseudo (e.g. :hover, :focus, :nth-child(odd), > a)
        if (isset($settings['_pseudo']) && is_array($settings['_pseudo'])) {
            foreach ($settings['_pseudo'] as $pseudo => $pseudoSettings) {
                if (!is_string($pseudo) || !is_array($pseudoSettings)) {
                    continue;
                }
                $suffix = $this->sanitizePseudoSuffix($pseudo);
                if ($suffix === '') {
                    continue;
                }
                $sep = (str_starts_with($suffix, ':') || str_starts_with($suffix, '[')) ? '' : ' ';
                $rule = $this->ruleBuilder->buildRule($selector . $sep . $suffix, $pseudoSettings);
                if ($rule !== '') {
                    $chunks[] = $rule;
                }
            }
        }

        // Responsive breakpoint overrides stored under _breakpoints[key]
        if (isset($settings['_breakpoints']) && is_array($settings['_breakpoints'])) {
            foreach ($this->breakpoints->getAll() as $bp) {
                if (!empty($bp['isBase'])) {
                    continue;
                }
                $bpKey = $bp['key'];
                if (!isset($settings['_breakpoints'][$bpKey]) || !is_array($settings['_breakpoints'][$bpKey])) {
                    continue;
                }
                $bpSettings = $settings['_breakpoints'][$bpKey];
                $bpChunks = [];
                $bpRule = $this->ruleBuilder->buildRule($selector, $bpSettings);
                if ($bpRule !== '') {
                    $bpChunks[] = $bpRule;
                }
                if (isset($bpSettings['_pseudo']) && is_array($bpSettings['_pseudo'])) {
                    foreach ($bpSettings['_pseudo'] as $pseudo => $pseudoSettings) {
                        if (!is_string($pseudo) || !is_array($pseudoSettings)) {
                            continue;
                        }
                        $suffix = $this->sanitizePseudoSuffix($pseudo);
                        if ($suffix === '') {
                            continue;
                        }
                        $sep = (str_starts_with($suffix, ':') || str_starts_with($suffix, '[')) ? '' : ' ';
                        $pRule = $this->ruleBuilder->buildRule($selector . $sep . $suffix, $pseudoSettings);
                        if ($pRule !== '') {
                            $bpChunks[] = $pRule;
                        }
                    }
                }
                if ($bpChunks !== []) {
                    $chunks[] = sprintf("@media (max-width: %dpx) {\n%s\n}", $bp['width'], implode("\n", $bpChunks));
                }
            }
        }

        return implode("\n", $chunks);
    }

    private function sanitizePseudoSuffix(string $pseudo): string
    {
        return trim((string) preg_replace('/[{};<]/', '', $pseudo));
    }
}
