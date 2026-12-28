<?php
declare(strict_types=1);

namespace Ragnamox\Styling;


if (!defined('ABSPATH')) {
    exit;
}
final class ThemeStyleEngine
{
    public const OPTION_NAME = 'ragnamox_theme_styles';

    public function __construct(
        private readonly CssRuleBuilder $ruleBuilder,
    ) {
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    public function getAll(): array
    {
        $stored = get_option(self::OPTION_NAME, null);
        return is_array($stored) && $stored !== [] ? $stored : self::defaults();
    }

    /**
     * @param array<string, mixed> $styles
     */
    public function save(array $styles): bool
    {
        return update_option(self::OPTION_NAME, $styles, false);
    }

    public function compileCss(): string
    {
        $styles = $this->getAll();
        $selectorMap = [
            'body' => 'body',
            'headings' => 'h1, h2, h3, h4, h5, h6',
            'links' => 'a',
            'container' => '.rgmx-container',
            'section' => '.rgmx-section',
            'button' => '.rgmx-button',
        ];

        $chunks = [];
        foreach ($selectorMap as $group => $selector) {
            if (!isset($styles[$group]) || !is_array($styles[$group])) {
                continue;
            }
            $rule = $this->ruleBuilder->buildRule($selector, $styles[$group]);
            if ($rule !== '') {
                $chunks[] = $rule;
            }
        }

        return implode("\n\n", $chunks);
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    public static function defaults(): array
    {
        return [
            'body' => ['_fontFamily' => 'system-ui, -apple-system, sans-serif', '_fontSize' => '16px', '_lineHeight' => '1.6', '_color' => '#18181b'],
            'container' => ['_maxWidth' => '1200px', '_margin' => ['left' => 'auto', 'right' => 'auto'], '_padding' => ['left' => '1.5rem', 'right' => '1.5rem']],
            'section' => ['_padding' => ['top' => '4rem', 'bottom' => '4rem']],
            'button' => ['_display' => 'inline-flex', '_alignItems' => 'center', '_padding' => ['top' => '0.625rem', 'bottom' => '0.625rem', 'left' => '1.25rem', 'right' => '1.25rem'], '_borderRadius' => '6px'],
        ];
    }
}
