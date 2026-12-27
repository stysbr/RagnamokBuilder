<?php
declare(strict_types=1);

namespace Ragnamok\WooCommerce;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Elements\ElementRegistry;
use Ragnamok\WooCommerce\Elements\Account\WooAccountV2Element;
use Ragnamok\WooCommerce\Elements\Archive\WooProductsElement;
use Ragnamok\WooCommerce\Elements\Cart\WooCartV2Element;
use Ragnamok\WooCommerce\Elements\Checkout\WooCheckoutV2Element;
use Ragnamok\WooCommerce\Elements\Product\ProductAddToCartElement;
use Ragnamok\WooCommerce\Elements\Product\ProductGalleryElement;
use Ragnamok\WooCommerce\Elements\Product\ProductPriceElement;
use Ragnamok\WooCommerce\Elements\Product\ProductTitleElement;

final class WooCatalogBootstrap
{
    public static function registerInto(ElementRegistry $registry): void
    {
        if (!class_exists('WooCommerce')) {
            return;
        }

        $elements = [
            new ProductTitleElement(),
            new ProductPriceElement(),
            new ProductAddToCartElement(),
            new ProductGalleryElement(),
            new WooProductsElement(),
            new WooCartV2Element(),
            new WooCheckoutV2Element(),
            new WooAccountV2Element(),
        ];

        foreach ($elements as $element) {
            $registry->register($element);
        }
    }
}
