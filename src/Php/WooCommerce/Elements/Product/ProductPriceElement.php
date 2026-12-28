<?php
declare(strict_types=1);

namespace Ragnamox\WooCommerce\Elements\Product;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\WooCommerce\Elements\AbstractWooElement;

final class ProductPriceElement extends AbstractWooElement
{
    public function name(): string { return 'woo-product-price'; }
    public function label(): string { return 'Product Price'; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $html = $this->captureHook(static fn() => woocommerce_template_single_price());
        return $this->wrapWoo($node, $html, 'rgmx-woo-price');
    }
}
