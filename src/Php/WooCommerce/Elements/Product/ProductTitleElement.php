<?php
declare(strict_types=1);

namespace Ragnamox\WooCommerce\Elements\Product;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\WooCommerce\Elements\AbstractWooElement;

final class ProductTitleElement extends AbstractWooElement
{
    public function name(): string { return 'woo-product-title'; }
    public function label(): string { return 'Product Title'; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $tag = $this->resolveTag($node, 'h1');
        return sprintf('<%1$s%2$s>%3$s</%1$s>', $tag, $this->renderRootAttrs($node, ['rgmx-woo-product-title', 'product_title']), esc_html(get_the_title()));
    }
}
