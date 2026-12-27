<?php
declare(strict_types=1);

namespace Ragnamok\WooCommerce\Elements\Product;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Domain\ElementNode;
use Ragnamok\WooCommerce\Elements\AbstractWooElement;

final class ProductAddToCartElement extends AbstractWooElement
{
    public function name(): string { return 'woo-product-add-to-cart'; }
    public function label(): string { return 'Add to Cart'; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $html = $this->captureHook(static fn() => woocommerce_template_single_add_to_cart());
        return $this->wrapWoo($node, $html, 'rgm-woo-add-to-cart');
    }
}
