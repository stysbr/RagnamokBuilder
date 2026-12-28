<?php
declare(strict_types=1);

namespace Ragnamox\WooCommerce\Elements\Cart;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\WooCommerce\Elements\AbstractWooElement;

final class WooCartV2Element extends AbstractWooElement
{
    public function name(): string { return 'woo-cart'; }
    public function label(): string { return 'Woo Cart'; }
    public function isNestable(): bool { return true; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $html = $childrenHtml !== '' ? $childrenHtml : do_shortcode('[woocommerce_cart]');
        return $this->wrapWoo($node, $html, 'rgmx-woo-cart');
    }
}
