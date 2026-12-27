<?php
declare(strict_types=1);

namespace Ragnamok\WooCommerce\Elements\Cart;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Domain\ElementNode;
use Ragnamok\WooCommerce\Elements\AbstractWooElement;

final class WooCartV2Element extends AbstractWooElement
{
    public function name(): string { return 'woo-cart'; }
    public function label(): string { return 'Woo Cart'; }
    public function isNestable(): bool { return true; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $html = $childrenHtml !== '' ? $childrenHtml : do_shortcode('[woocommerce_cart]');
        return $this->wrapWoo($node, $html, 'rgm-woo-cart');
    }
}
