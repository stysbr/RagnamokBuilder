<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Closure;
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;
use Ragnamox\Rendering\HtmlAttributeBuilder;

final class ImageElement extends AbstractElement
{
    /**
     * @param (Closure(): bool)|null $isLazyLoadDisabled
     */
    public function __construct(
        private readonly ?Closure $isLazyLoadDisabled = null,
    ) {
    }
    public function name(): string { return 'image'; }
    public function label(): string { return 'Image'; }
    public function category(): string { return 'basic'; }

    public function controls(): array
    {
        return [
            'src' => ['type' => 'image', 'default' => ''],
            'alt' => ['type' => 'text', 'default' => ''],
            'loading' => ['type' => 'select', 'default' => 'lazy', 'options' => ['lazy', 'eager']],
            'fetchpriority' => ['type' => 'select', 'default' => '', 'options' => ['high', 'low', 'auto']],
            'decoding' => ['type' => 'select', 'default' => 'async', 'options' => ['async', 'sync', 'auto']],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $src = isset($node->settings['src']) && is_string($node->settings['src']) ? esc_url($node->settings['src']) : '';
        if ($src === '') {
            return '';
        }

        $disableLazy = $this->isLazyLoadDisabled !== null ? ($this->isLazyLoadDisabled)() : false;

        $attrs = $this->rootAttributes($node, ['rgmx-image']);
        $attrs['src'] = $src;
        $attrs['alt'] = isset($node->settings['alt']) && is_string($node->settings['alt']) ? $node->settings['alt'] : '';
        $loading = ($node->settings['loading'] ?? 'lazy') === 'eager' ? 'eager' : 'lazy';
        $attrs['loading'] = $disableLazy ? 'eager' : $loading;

        $fp = isset($node->settings['fetchpriority']) && is_string($node->settings['fetchpriority']) ? $node->settings['fetchpriority'] : '';
        if (in_array($fp, ['high', 'low', 'auto'], true)) {
            $attrs['fetchpriority'] = $fp;
        }
        $dec = isset($node->settings['decoding']) && is_string($node->settings['decoding']) ? $node->settings['decoding'] : '';
        if (in_array($dec, ['async', 'sync', 'auto'], true)) {
            $attrs['decoding'] = $dec;
        }

        return '<img' . HtmlAttributeBuilder::build($attrs) . ' />';
    }
}
