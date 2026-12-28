<?php
declare(strict_types=1);

namespace Ragnamox\WooCommerce;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\DynamicData\DynamicDataParser;

final class WooBootstrap
{
    public function __construct(
        private readonly ?DynamicDataParser $dynamicData = null,
    ) {
    }

    public function isActive(): bool
    {
        return class_exists('WooCommerce');
    }

    public function register(): void
    {
        $this->registerDynamicTags();

        if (!$this->isActive()) {
            return;
        }

        add_action('after_setup_theme', [$this, 'addSupports']);
    }

    public function registerDynamicTags(): void
    {
        if ($this->dynamicData === null) {
            return;
        }

        $this->dynamicData->registerProvider('woo_price', static function (): string {
            if (!function_exists('wc_get_product')) {
                return '';
            }
            $product = wc_get_product(get_the_ID());
            return $product && method_exists($product, 'get_price_html')
                ? wp_kses_post((string) $product->get_price_html())
                : '';
        });

        $this->dynamicData->registerProvider('woo_sku', static function (): string {
            if (!function_exists('wc_get_product')) {
                return '';
            }
            $product = wc_get_product(get_the_ID());
            return $product && method_exists($product, 'get_sku')
                ? esc_html((string) $product->get_sku())
                : '';
        });

        $this->dynamicData->registerProvider('woo_stock', static function (): string {
            if (!function_exists('wc_get_product')) {
                return '';
            }
            $product = wc_get_product(get_the_ID());
            if (!$product || !method_exists($product, 'is_in_stock')) {
                return '';
            }
            return esc_html($product->is_in_stock() ? __('In stock', 'ragnamox') : __('Out of stock', 'ragnamox'));
        });
    }

    public function addSupports(): void
    {
        add_theme_support('woocommerce');
        add_theme_support('wc-product-gallery-zoom');
        add_theme_support('wc-product-gallery-lightbox');
        add_theme_support('wc-product-gallery-slider');
    }

    /**
     * @return list<string>
     */
    public static function templateGroups(): array
    {
        return ['product', 'archive', 'cart', 'checkout', 'account'];
    }
}
