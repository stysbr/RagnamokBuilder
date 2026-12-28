<?php
declare(strict_types=1);

namespace Ragnamox\WooCommerce\Elements\Archive;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\WooCommerce\Elements\AbstractWooElement;

final class WooProductsElement extends AbstractWooElement
{
    public function name(): string { return 'woo-products'; }
    public function label(): string { return 'Products Grid'; }

    public function controls(): array
    {
        return [
            'columns' => ['type' => 'number', 'default' => 4],
            'limit' => ['type' => 'number', 'default' => 12],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $cols = isset($node->settings['columns']) ? min(12, max(1, (int) $node->settings['columns'])) : 4;
        $limit = isset($node->settings['limit']) ? min(100, max(1, (int) $node->settings['limit'])) : 12;
        $html = do_shortcode(sprintf('[products limit="%d" columns="%d" paginate="true"]', $limit, $cols));
        return $this->wrapWoo($node, $html, 'rgmx-woo-products');
    }
}
