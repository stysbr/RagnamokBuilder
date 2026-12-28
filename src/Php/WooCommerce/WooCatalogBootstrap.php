<?php
declare(strict_types=1);

namespace Ragnamox\WooCommerce;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Elements\ElementRegistry;
use Ragnamox\WooCommerce\Elements\Account\WooAccountV2Element;
use Ragnamox\WooCommerce\Elements\Archive\WooProductsElement;
use Ragnamox\WooCommerce\Elements\Cart\WooCartV2Element;
use Ragnamox\WooCommerce\Elements\Checkout\WooCheckoutV2Element;
use Ragnamox\WooCommerce\Elements\Product\ProductAddToCartElement;
use Ragnamox\WooCommerce\Elements\Product\ProductGalleryElement;
use Ragnamox\WooCommerce\Elements\Product\ProductPriceElement;
use Ragnamox\WooCommerce\Elements\Product\ProductTitleElement;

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
