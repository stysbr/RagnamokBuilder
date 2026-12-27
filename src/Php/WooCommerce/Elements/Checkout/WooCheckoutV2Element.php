<?php
declare(strict_types=1);

namespace Ragnamok\WooCommerce\Elements\Checkout;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Domain\ElementNode;
use Ragnamok\WooCommerce\Elements\AbstractWooElement;

final class WooCheckoutV2Element extends AbstractWooElement
{
    public function name(): string { return 'woo-checkout'; }
    public function label(): string { return 'Woo Checkout'; }
    public function isNestable(): bool { return true; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $html = $childrenHtml !== '' ? $childrenHtml : do_shortcode('[woocommerce_checkout]');
        return $this->wrapWoo($node, $html, 'rgm-woo-checkout');
    }
}
