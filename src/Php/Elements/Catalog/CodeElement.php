<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Closure;
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;
use Ragnamox\Elements\CodeSignatureGuard;
use Ragnamox\Styling\CssRuleBuilder;

final class CodeElement extends AbstractElement
{
    /**
     * @param (Closure(): bool)|null $isDynamicPhpEnabled
     */
    public function __construct(
        private readonly ?Closure $isDynamicPhpEnabled = null,
        private readonly ?CodeSignatureGuard $signatureGuard = null,
    ) {
    }
    public function name(): string { return 'code'; }
    public function label(): string { return 'Code (HTML/CSS/JS)'; }
    public function category(): string { return 'code'; }

    public function controls(): array
    {
        return [
            'html' => ['type' => 'code', 'language' => 'html', 'default' => ''],
            'css' => ['type' => 'code', 'language' => 'css', 'default' => ''],
            'js' => ['type' => 'code', 'language' => 'javascript', 'default' => ''],
            'execute_php' => ['type' => 'checkbox', 'default' => false],
            'php' => ['type' => 'code', 'language' => 'php', 'default' => ''],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $html = isset($node->settings['html']) && is_string($node->settings['html']) ? $node->settings['html'] : '';
        $css = isset($node->settings['css']) && is_string($node->settings['css']) ? trim($node->settings['css']) : '';
        $js = isset($node->settings['js']) && is_string($node->settings['js']) ? trim($node->settings['js']) : '';
        $executePhp = !empty($node->settings['execute_php']);
        $php = isset($node->settings['php']) && is_string($node->settings['php']) ? trim($node->settings['php']) : '';
        $signature = isset($node->settings['php_signature']) && is_string($node->settings['php_signature'])
            ? $node->settings['php_signature']
            : '';

        $output = '';
        if ($css !== '') {
            $safeCss = CssRuleBuilder::stripStyleCloseTags($css);
            $output .= '<style data-rgmx-css="' . esc_attr($node->id) . '">' . $safeCss . '</style>';
        }
        $output .= $html;

        if ($executePhp && $php !== '') {
            $output .= $this->renderSignedPhp($php, $signature);
        }

        if ($js !== '') {
            $safeJs = $js;
            $prevJs = null;
            while ($safeJs !== $prevJs) {
                $prevJs = $safeJs;
                $safeJs = preg_replace('#<\s*/\s*script\b[^>]*>?#i', '<\\/script>', $safeJs) ?? '';
            }
            $output .= '<script data-rgmx-js="' . esc_attr($node->id) . '">' . $safeJs . '</script>';
        }

        $attrs = $this->renderRootAttrs($node, ['rgmx-code']);
        return sprintf('<div%s>%s</div>', $attrs, $output);
    }

    private function renderSignedPhp(string $php, string $signature): string
    {
        if ($this->isDynamicPhpEnabled === null || $this->signatureGuard === null) {
            return '';
        }
        if (!($this->isDynamicPhpEnabled)()) {
            return '';
        }
        if (!$this->signatureGuard->verify($php, $signature)) {
            return '';
        }

        $code = preg_replace('/^\s*<\?(?:php)?\s*/i', '', $php) ?? $php;
        $code = preg_replace('/\?>\s*$/', '', $code) ?? $code;

        ob_start();
        try {
            eval($code);
            return (string) ob_get_contents();
        } catch (\Throwable) {
            return '';
        } finally {
            ob_end_clean();
        }
    }
}
