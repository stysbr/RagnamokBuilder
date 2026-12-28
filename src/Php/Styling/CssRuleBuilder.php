<?php
declare(strict_types=1);

namespace Ragnamox\Styling;


if (!defined('ABSPATH')) {
    exit;
}
final class CssRuleBuilder
{
    /** @var array<string, string> */
    private const SIMPLE_MAP = [
        '_display' => 'display',
        '_direction' => 'flex-direction',
        '_flexWrap' => 'flex-wrap',
        '_justifyContent' => 'justify-content',
        '_alignItems' => 'align-items',
        '_justifyItems' => 'justify-items',
        '_alignSelf' => 'align-self',
        '_alignContent' => 'align-content',
        '_gap' => 'gap',
        '_rowGap' => 'row-gap',
        '_columnGap' => 'column-gap',
        '_gridTemplateColumns' => 'grid-template-columns',
        '_gridTemplateRows' => 'grid-template-rows',
        '_gridAutoFlow' => 'grid-auto-flow',
        '_gridColumn' => 'grid-column',
        '_gridRow' => 'grid-row',
        '_width' => 'width',
        '_minWidth' => 'min-width',
        '_maxWidth' => 'max-width',
        '_height' => 'height',
        '_minHeight' => 'min-height',
        '_maxHeight' => 'max-height',
        '_position' => 'position',
        '_top' => 'top',
        '_right' => 'right',
        '_bottom' => 'bottom',
        '_left' => 'left',
        '_zIndex' => 'z-index',
        '_overflow' => 'overflow',
        '_opacity' => 'opacity',
        '_color' => 'color',
        '_fontFamily' => 'font-family',
        '_fontSize' => 'font-size',
        '_fontWeight' => 'font-weight',
        '_lineHeight' => 'line-height',
        '_letterSpacing' => 'letter-spacing',
        '_textAlign' => 'text-align',
        '_textTransform' => 'text-transform',
        '_textDecoration' => 'text-decoration',
        '_backgroundColor' => 'background-color',
        '_backgroundImage' => 'background-image',
        '_backgroundSize' => 'background-size',
        '_backgroundPosition' => 'background-position',
        '_backgroundRepeat' => 'background-repeat',
        '_borderRadius' => 'border-radius',
        '_border' => 'border',
        '_borderStyle' => 'border-style',
        '_borderColor' => 'border-color',
        '_boxShadow' => 'box-shadow',
        '_transform' => 'transform',
        '_filter' => 'filter',
        '_backdropFilter' => 'backdrop-filter',
        '_mixBlendMode' => 'mix-blend-mode',
        '_transition' => 'transition',
        '_cursor' => 'cursor',
        '_content' => 'content',
    ];

    /**
     * Convert a Ragnamox settings map into CSS declarations.
     *
     * @param array<string, mixed> $settings
     * @return list<string>
     */
    public function buildDeclarations(array $settings): array
    {
        $declarations = [];

        $overlay = isset($settings['_backgroundOverlay']) && is_scalar($settings['_backgroundOverlay'])
            ? self::sanitizeCssValue((string) $settings['_backgroundOverlay'])
            : '';
        $bgImage = isset($settings['_backgroundImage']) && is_scalar($settings['_backgroundImage'])
            ? self::sanitizeCssValue((string) $settings['_backgroundImage'])
            : '';

        foreach (self::SIMPLE_MAP as $key => $property) {
            if ($key === '_backgroundImage' && $overlay !== '' && $bgImage !== '') {
                $declarations[] = sprintf('background-image: linear-gradient(%s, %s), %s;', $overlay, $overlay, $bgImage);
                continue;
            }
            if (!isset($settings[$key]) || !is_scalar($settings[$key])) {
                continue;
            }
            $value = self::sanitizeCssValue((string) $settings[$key]);
            if ($value !== '') {
                $declarations[] = sprintf('%s: %s;', $property, $value);
            }
        }
        if ($overlay !== '' && $bgImage === '') {
            $safeOverlay = self::sanitizeCssValue($overlay);
            if ($safeOverlay !== '') {
                $declarations[] = sprintf('background-image: linear-gradient(%s, %s);', $safeOverlay, $safeOverlay);
            }
        }

        $declarations = array_merge($declarations, $this->buildSpacing($settings, '_padding', 'padding'));
        $declarations = array_merge($declarations, $this->buildSpacing($settings, '_margin', 'margin'));
        $declarations = array_merge($declarations, $this->buildBorderBox($settings));

        return $declarations;
    }

    /**
     * @param array<string, mixed> $settings
     */
    public function buildRule(string $selector, array $settings): string
    {
        $declarations = $this->buildDeclarations($settings);
        $customCss = isset($settings['_cssCustom']) && is_string($settings['_cssCustom'])
            ? trim($this->sanitizeCss($settings['_cssCustom']))
            : '';

        $topLevelCustom = '';
        if ($customCss !== '') {
            if (str_contains($customCss, '%root%') || str_contains($customCss, '{')) {
                $topLevelCustom = str_replace('%root%', $selector, $customCss);
            } else {
                $declarations[] = $customCss;
            }
        }

        $chunks = [];
        if ($declarations !== []) {
            $chunks[] = sprintf("%s {\n  %s\n}", $selector, implode("\n  ", $declarations));
        }
        if ($topLevelCustom !== '') {
            $chunks[] = $topLevelCustom;
        }

        return implode("\n", $chunks);
    }

    public static function stripStyleCloseTags(string $css): string
    {
        $prev = null;
        $curr = $css;
        while ($curr !== $prev) {
            $prev = $curr;
            $next = preg_replace('#<\s*/\s*style\b[^>]*>?#i', '', $curr);
            if ($next === null) {
                return '';
            }
            $curr = $next;
        }
        return $curr;
    }

    public static function sanitizeCssValue(string $value): string
    {
        $value = trim($value);
        if ($value === '' || str_contains($value, '<') || str_contains($value, ';') || str_contains($value, '}') || str_contains($value, '{')) {
            return '';
        }
        return self::stripStyleCloseTags($value);
    }

    private function sanitizeCss(string $css): string
    {
        return self::stripStyleCloseTags($css);
    }

    /**
     * @param array<string, mixed> $settings
     * @return list<string>
     */
    private function buildSpacing(array $settings, string $key, string $property): array
    {
        if (!isset($settings[$key]) || !is_array($settings[$key])) {
            return [];
        }

        $out = [];
        foreach (['top', 'right', 'bottom', 'left'] as $side) {
            if (!isset($settings[$key][$side]) || !is_scalar($settings[$key][$side])) {
                continue;
            }
            $val = self::sanitizeCssValue((string) $settings[$key][$side]);
            if ($val !== '') {
                $out[] = sprintf('%s-%s: %s;', $property, $side, $val);
            }
        }

        return $out;
    }

    /**
     * @param array<string, mixed> $settings
     * @return list<string>
     */
    private function buildBorderBox(array $settings): array
    {
        $out = [];
        if (isset($settings['_borderWidth']) && is_array($settings['_borderWidth'])) {
            foreach (['top', 'right', 'bottom', 'left'] as $side) {
                if (!isset($settings['_borderWidth'][$side]) || !is_scalar($settings['_borderWidth'][$side])) {
                    continue;
                }
                $val = self::sanitizeCssValue((string) $settings['_borderWidth'][$side]);
                if ($val !== '') {
                    $out[] = sprintf('border-%s-width: %s;', $side, $val);
                }
            }
        }

        if (isset($settings['_borderRadiusBox']) && is_array($settings['_borderRadiusBox'])) {
            $map = [
                'top' => 'border-top-left-radius',
                'right' => 'border-top-right-radius',
                'bottom' => 'border-bottom-right-radius',
                'left' => 'border-bottom-left-radius',
            ];
            foreach ($map as $key => $prop) {
                if (!isset($settings['_borderRadiusBox'][$key]) || !is_scalar($settings['_borderRadiusBox'][$key])) {
                    continue;
                }
                $val = self::sanitizeCssValue((string) $settings['_borderRadiusBox'][$key]);
                if ($val !== '') {
                    $out[] = sprintf('%s: %s;', $prop, $val);
                }
            }
        }

        return $out;
    }
}
