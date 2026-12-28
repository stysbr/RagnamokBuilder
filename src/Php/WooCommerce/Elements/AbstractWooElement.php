<?php
declare(strict_types=1);

namespace Ragnamox\WooCommerce\Elements;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

abstract class AbstractWooElement extends AbstractElement
{
    public function category(): string
    {
        return 'woocommerce';
    }

    protected function captureHook(callable $callback): string
    {
        if (!class_exists('WooCommerce')) {
            return '';
        }

        ob_start();
        $callback();
        return (string) ob_get_clean();
    }

    protected function wrapWoo(ElementNode $node, string $html, string $extraClass = ''): string
    {
        if ($html === '') {
            return '';
        }
        $classes = ['rgmx-woo'];
        if ($extraClass !== '') {
            $classes[] = $extraClass;
        }
        return sprintf('<div%s>%s</div>', $this->renderRootAttrs($node, $classes), $html);
    }
}
