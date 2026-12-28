<?php
declare(strict_types=1);

namespace Ragnamox\WooCommerce\Elements\Checkout;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\WooCommerce\Elements\AbstractWooElement;

final class WooCheckoutV2Element extends AbstractWooElement
{
    public function name(): string { return 'woo-checkout'; }
    public function label(): string { return 'Woo Checkout'; }
    public function isNestable(): bool { return true; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $html = $childrenHtml !== '' ? $childrenHtml : do_shortcode('[woocommerce_checkout]');
        return $this->wrapWoo($node, $html, 'rgmx-woo-checkout');
    }
}
