<?php
declare(strict_types=1);

namespace Ragnamok\WooCommerce\Elements\Account;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Domain\ElementNode;
use Ragnamok\WooCommerce\Elements\AbstractWooElement;

final class WooAccountV2Element extends AbstractWooElement
{
    public function name(): string { return 'woo-account'; }
    public function label(): string { return 'Woo My Account'; }
    public function isNestable(): bool { return true; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $html = $childrenHtml !== '' ? $childrenHtml : do_shortcode('[woocommerce_my_account]');
        return $this->wrapWoo($node, $html, 'rgm-woo-account');
    }
}
