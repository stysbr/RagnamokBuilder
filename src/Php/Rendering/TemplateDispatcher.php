<?php
declare(strict_types=1);

namespace Ragnamox\Rendering;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Core\ThemeKernel;
use Ragnamox\Templates\TemplateResolver;

final class TemplateDispatcher
{
    public static function renderHeader(): void
    {
        $container = ThemeKernel::boot()->container();
        $templateId = $container->get(TemplateResolver::class)->resolveActiveTemplateId('header');
        if ($templateId > 0) {
            $html = $container->get(PageRenderer::class)->renderPost($templateId);
            if ($html !== '') {
                echo '<header class="rgmx-header">' . $html . '</header>';
                return;
            }
        }

        echo '<header class="rgmx-header"><div class="rgmx-container">';
        echo '<a class="rgmx-site-title" href="' . esc_url(home_url('/')) . '">' . esc_html(get_bloginfo('name')) . '</a>';
        echo '</div></header>';
    }

    public static function renderFooter(): void
    {
        $container = ThemeKernel::boot()->container();
        $templateId = $container->get(TemplateResolver::class)->resolveActiveTemplateId('footer');
        if ($templateId > 0) {
            $html = $container->get(PageRenderer::class)->renderPost($templateId);
            if ($html !== '') {
                echo '<footer class="rgmx-footer">' . $html . '</footer>';
                return;
            }
        }

        echo '<footer class="rgmx-footer"><div class="rgmx-container">';
        echo '<p>' . esc_html(sprintf('© %s %s', gmdate('Y'), get_bloginfo('name'))) . '</p>';
        echo '</div></footer>';
    }

    public static function renderTemplate(string $context): void
    {
        echo '<main id="main" class="rgmx-main" data-rgmx-template="' . esc_attr($context) . '">';
        $container = ThemeKernel::boot()->container();
        $pageRenderer = $container->get(PageRenderer::class);

        $resolver = $container->get(TemplateResolver::class);
        $templateId = self::resolveContextTemplateId($resolver, $context);
        if ($templateId > 0) {
            $isSingularCtx = in_array($context, ['page', 'single', 'product'], true)
                || (function_exists('is_singular') && is_singular());
            if ($isSingularCtx && have_posts()) {
                the_post();
            }
            $tplHtml = $pageRenderer->renderPost($templateId);
            if ($tplHtml !== '') {
                echo $tplHtml . '</main>';
                return;
            }
            if ($isSingularCtx && function_exists('rewind_posts')) {
                rewind_posts();
            }
        }

        if ($context === '404') {
            echo '<section class="rgmx-section"><div class="rgmx-container"><h1>' . esc_html__('Page Not Found', 'ragnamox') . '</h1></div></section></main>';
            return;
        }

        if ($context === 'comments' && comments_open()) {
            comment_form();
            echo '</main>';
            return;
        }

        if ($context === 'sidebar' && is_active_sidebar('ragnamox-main-sidebar')) {
            dynamic_sidebar('ragnamox-main-sidebar');
            echo '</main>';
            return;
        }

        while (have_posts()) {
            the_post();
            $postId = (int) get_the_ID();
            $builderHtml = $pageRenderer->renderPost($postId);
            if ($builderHtml !== '') {
                echo $builderHtml;
                continue;
            }

            echo '<article id="post-' . esc_attr((string) $postId) . '" class="rgmx-article">';
            echo '<h1>' . esc_html(get_the_title()) . '</h1>';
            echo '<div class="rgmx-entry-content">';
            the_content();
            echo '</div></article>';
        }

        echo '</main>';
    }

    private static function resolveContextTemplateId(TemplateResolver $resolver, string $context): int
    {
        $candidates = [];
        if (function_exists('is_product') && is_product()) {
            $candidates[] = 'product';
        } elseif (
            (function_exists('is_shop') && is_shop())
            || (function_exists('is_product_category') && is_product_category())
            || (function_exists('is_product_tag') && is_product_tag())
        ) {
            $candidates[] = 'shop';
        }

        $candidates[] = $context;
        if ($context === 'page') {
            $candidates[] = 'single';
        }

        foreach (array_unique($candidates) as $candidate) {
            $id = $resolver->resolveActiveTemplateId($candidate);
            if ($id > 0) {
                return $id;
            }
        }

        return 0;
    }
}
