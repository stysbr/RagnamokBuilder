<?php
declare(strict_types=1);

namespace Ragnamox\Motion;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Templates\TemplateResolver;

final class GsapAssetEnqueuer
{
    public function __construct(
        private readonly TimelineRepository $timelines,
        private readonly GsapConfigSerializer $serializer,
        private readonly ?TemplateResolver $templateResolver = null,
    ) {
    }

    public function register(): void
    {
        add_action('wp_enqueue_scripts', [$this, 'maybeEnqueue']);
        add_filter('script_loader_tag', [$this, 'ensureModuleType'], 10, 3);
    }

    public function ensureModuleType(string $tag, string $handle, string $src): string
    {
        if ($handle !== 'ragnamox-gsap-runtime') {
            return $tag;
        }
        if (preg_match('/\stype=(["\'])[^"\']*\1/i', $tag) === 1) {
            return (string) preg_replace('/\stype=(["\'])[^"\']*\1/i', ' type="module"', $tag, 1);
        }
        return str_replace('<script ', '<script type="module" ', $tag);
    }

    public function maybeEnqueue(): void
    {
        $postIds = [];
        $currentId = (int) get_queried_object_id();
        if ($currentId > 0) {
            $postIds[] = $currentId;
        }

        if ($this->templateResolver !== null) {
            $contexts = ['header', 'footer'];
            if (function_exists('is_404') && is_404()) {
                $contexts[] = '404';
            } elseif (function_exists('is_search') && is_search()) {
                $contexts[] = 'search';
            } elseif (function_exists('is_product') && is_product()) {
                $contexts[] = 'product';
                $contexts[] = 'single';
            } elseif ((function_exists('is_shop') && is_shop()) || (function_exists('is_product_category') && is_product_category())) {
                $contexts[] = 'shop';
                $contexts[] = 'archive';
            } elseif (function_exists('is_archive') && (is_archive() || is_home())) {
                $contexts[] = 'archive';
            } elseif (function_exists('is_singular') && is_singular()) {
                if (is_page()) {
                    $contexts[] = 'page';
                }
                $contexts[] = 'single';
            }

            foreach ($contexts as $ctx) {
                $tplId = $this->templateResolver->resolveActiveTemplateId($ctx);
                if ($tplId > 0) {
                    $postIds[] = $tplId;
                }
            }
            foreach ($this->templateResolver->resolveActiveTemplateIds('popup') as $popupId) {
                if ($popupId > 0) {
                    $postIds[] = $popupId;
                }
            }
        }

        $list = [];
        foreach (array_unique($postIds) as $pid) {
            foreach ($this->timelines->getForPost($pid) as $tl) {
                $list[] = $tl;
            }
        }

        $json = $this->serializer->serialize($list);
        if ($json === '') {
            return;
        }

        $runtimePath = RAGNAMOX_THEME_DIR . '/dist/assets/gsap-runtime.js';
        if (is_readable($runtimePath)) {
            $ver = (string) filemtime($runtimePath);
            wp_enqueue_script(
                'ragnamox-gsap-runtime',
                RAGNAMOX_THEME_URI . '/dist/assets/gsap-runtime.js',
                [],
                $ver,
                true
            );
            wp_script_add_data('ragnamox-gsap-runtime', 'type', 'module');
            wp_add_inline_script('ragnamox-gsap-runtime', 'window.__RGMX_TIMELINES__ = ' . $json . ';', 'before');
        }
    }
}
