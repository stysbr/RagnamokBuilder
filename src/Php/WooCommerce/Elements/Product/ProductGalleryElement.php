<?php
declare(strict_types=1);

namespace Ragnamox\WooCommerce\Elements\Product;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\WooCommerce\Elements\AbstractWooElement;

final class ProductGalleryElement extends AbstractWooElement
{
    public function name(): string { return 'woo-product-gallery'; }
    public function label(): string { return 'Product Gallery'; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $html = $this->captureHook(static fn() => woocommerce_show_product_images());
        return $this->wrapWoo($node, $html, 'rgmx-woo-gallery');
    }
}
