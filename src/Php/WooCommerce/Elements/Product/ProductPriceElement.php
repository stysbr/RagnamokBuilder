<?php
declare(strict_types=1);

namespace Ragnamok\WooCommerce\Elements\Product;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Domain\ElementNode;
use Ragnamok\WooCommerce\Elements\AbstractWooElement;

final class ProductPriceElement extends AbstractWooElement
{
    public function name(): string { return 'woo-product-price'; }
    public function label(): string { return 'Product Price'; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $html = $this->captureHook(static fn() => woocommerce_template_single_price());
        return $this->wrapWoo($node, $html, 'rgm-woo-price');
    }
}
