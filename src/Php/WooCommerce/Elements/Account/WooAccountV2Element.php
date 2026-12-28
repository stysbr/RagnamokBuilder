<?php
declare(strict_types=1);

namespace Ragnamox\WooCommerce\Elements\Account;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\WooCommerce\Elements\AbstractWooElement;

final class WooAccountV2Element extends AbstractWooElement
{
    public function name(): string { return 'woo-account'; }
    public function label(): string { return 'Woo My Account'; }
    public function isNestable(): bool { return true; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $html = $childrenHtml !== '' ? $childrenHtml : do_shortcode('[woocommerce_my_account]');
        return $this->wrapWoo($node, $html, 'rgmx-woo-account');
    }
}
