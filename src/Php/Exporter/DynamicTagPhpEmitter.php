<?php
declare(strict_types=1);

namespace Ragnamox\Exporter;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Compiles individual Ragnamox dynamic tags (e.g. {post_title}, {post_meta:key})
 * into context-escaped WordPress PHP snippets.
 */
final class DynamicTagPhpEmitter
{
    /**
     * @return array{0: string, 1: bool}|null [phpSnippet, needsUrlSafeToken]
     */
    public function emit(string $tag, string $rawArgs, string $context, bool $atUrlStart): ?array
    {
        $isUrl = ($context === 'url');
        $isAttr = ($context === 'attr');
        $urlSafe = ($isUrl && $atUrlStart);

        return match ($tag) {
            'post_title' => $this->emitTextOrRaw('(string) get_the_title()', $isUrl, $isAttr, $atUrlStart, $urlSafe),
            'post_excerpt' => $this->emitRichText('get_the_excerpt()', $isUrl, $isAttr, $atUrlStart, true),
            'post_url' => $this->emitUrl('(string) get_permalink()', $isUrl, $isAttr, $atUrlStart),
            'post_id' => [$this->wrapScalar('(string) get_the_ID()', $isUrl, $isAttr, $atUrlStart), false],
            'site_title' => $this->emitTextOrRaw("(string) get_bloginfo('name')", $isUrl, $isAttr, $atUrlStart, $urlSafe),
            'site_url' => $this->emitUrl("home_url('/')", $isUrl, $isAttr, $atUrlStart),
            'current_year' => [$this->wrapScalar("gmdate('Y')", $isUrl, $isAttr, $atUrlStart), false],
            'post_meta' => $this->emitPostMeta($rawArgs, $isUrl, $isAttr, $atUrlStart),
            'woo_price' => $this->emitWooPrice($isUrl, $isAttr, $atUrlStart),
            'woo_sku' => [
                $this->wrapScalar("(function_exists('wc_get_product') && (\$p = wc_get_product(get_the_ID())) && method_exists(\$p, 'get_sku')) ? (string) \$p->get_sku() : ''", $isUrl, $isAttr, $atUrlStart),
                false,
            ],
            'woo_stock' => [
                $this->wrapScalar("(function_exists('wc_get_product') && (\$p = wc_get_product(get_the_ID())) && method_exists(\$p, 'is_in_stock')) ? (\$p->is_in_stock() ? __('In stock', 'ragnamox') : __('Out of stock', 'ragnamox')) : ''", $isUrl, $isAttr, $atUrlStart),
                false,
            ],
            default => null,
        };
    }

    /**
     * @return array{0: string, 1: bool}
     */
    private function emitTextOrRaw(string $expr, bool $isUrl, bool $isAttr, bool $atUrlStart, bool $urlSafe): array
    {
        if ($isUrl && !$atUrlStart) {
            return ["<?php echo rawurlencode(html_entity_decode({$expr}, ENT_QUOTES | ENT_HTML5, 'UTF-8')); ?>", false];
        }
        return [$this->wrapScalar($expr, $isUrl, $isAttr, $atUrlStart), $urlSafe];
    }

    /**
     * @return array{0: string, 1: bool}
     */
    private function emitRichText(string $expr, bool $isUrl, bool $isAttr, bool $atUrlStart, bool $decodeEntities): array
    {
        if ($isUrl) {
            if ($atUrlStart) {
                return ['', false];
            }
            $inner = $decodeEntities
                ? "html_entity_decode(wp_strip_all_tags({$expr}), ENT_QUOTES | ENT_HTML5, 'UTF-8')"
                : "wp_strip_all_tags({$expr})";
            return ["<?php echo rawurlencode({$inner}); ?>", false];
        }
        if ($isAttr) {
            return ["<?php echo esc_attr(wp_strip_all_tags({$expr})); ?>", false];
        }
        return ["<?php echo wp_kses_post({$expr}); ?>", false];
    }

    /**
     * @return array{0: string, 1: bool}
     */
    private function emitUrl(string $expr, bool $isUrl, bool $isAttr, bool $atUrlStart): array
    {
        if ($isUrl) {
            return [
                $atUrlStart ? "<?php echo esc_url({$expr}); ?>" : "<?php echo rawurlencode({$expr}); ?>",
                $atUrlStart,
            ];
        }
        if ($isAttr) {
            return ["<?php echo esc_attr(esc_url_raw({$expr})); ?>", false];
        }
        return ["<?php echo esc_url({$expr}); ?>", true];
    }

    /**
     * @return array{0: string, 1: bool}
     */
    private function emitPostMeta(string $rawArgs, bool $isUrl, bool $isAttr, bool $atUrlStart): array
    {
        $parts = explode(':', $rawArgs);
        $metaKey = trim($parts[0]);
        if ($metaKey === '' || str_starts_with($metaKey, '_') || preg_match('/^[a-zA-Z0-9][a-zA-Z0-9_.:-]*$/', $metaKey) !== 1) {
            return ['', false];
        }
        $keyLiteral = var_export($metaKey, true);
        if ($isUrl) {
            $scalarExpr = "(static function (mixed \$v): string { return is_scalar(\$v) ? (string) \$v : ''; })(get_post_meta(get_the_ID(), {$keyLiteral}, true))";
            return [
                $atUrlStart ? "<?php echo esc_url({$scalarExpr}); ?>" : "<?php echo rawurlencode({$scalarExpr}); ?>",
                $atUrlStart,
            ];
        }
        $metaExpr = "(static function (mixed \$v): string { return is_array(\$v) ? implode(', ', array_filter(array_map(static fn(\$i): string => is_scalar(\$i) ? trim((string) \$i) : '', \$v), static fn(string \$s): bool => \$s !== '')) : (is_scalar(\$v) ? (string) \$v : ''); })(get_post_meta(get_the_ID(), {$keyLiteral}, true))";
        return [$this->wrapScalar($metaExpr, false, $isAttr, false), false];
    }

    /**
     * @return array{0: string, 1: bool}
     */
    private function emitWooPrice(bool $isUrl, bool $isAttr, bool $atUrlStart): array
    {
        $expr = "(function_exists('wc_get_product') && (\$p = wc_get_product(get_the_ID())) && method_exists(\$p, 'get_price_html')) ? (string) \$p->get_price_html() : ''";
        return $this->emitRichText($expr, $isUrl, $isAttr, $atUrlStart, false);
    }

    private function wrapScalar(string $expr, bool $isUrl, bool $isAttr, bool $atUrlStart): string
    {
        if ($isUrl) {
            return $atUrlStart ? "<?php echo esc_url({$expr}); ?>" : "<?php echo rawurlencode({$expr}); ?>";
        }
        if ($isAttr) {
            return "<?php echo esc_attr({$expr}); ?>";
        }
        return "<?php echo esc_html({$expr}); ?>";
    }
}
