<?php
declare(strict_types=1);

namespace Ragnamok\Styling;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Admin\SettingsRepository;
use Ragnamok\Components\ComponentPropertyResolver;
use Ragnamok\Components\ComponentRepository;
use Ragnamok\Core\ThemeKernel;
use Ragnamok\Storage\PageContentRepository;
use Ragnamok\Templates\TemplatePostType;
use Ragnamok\Templates\TemplateResolver;

final class FrontendStyleEnqueuer
{
    public function __construct(
        private readonly SettingsRepository $settingsRepository,
        private readonly PageContentRepository $contentRepository,
        private readonly ResponsiveCssCompiler $compiler,
        private readonly DerivedCssCacheStore $cacheStore,
        private readonly CustomFontStore $fontStore,
    ) {
    }

    public function register(): void
    {
        add_action('wp_head', [$this, 'outputFontPreloads'], 1);
        add_action('wp_enqueue_scripts', [$this, 'enqueueFrontendStyles']);
        add_action('ragnamok_after_save_page_content', [$this, 'rebuildPostCssCache'], 10, 2);
        add_action('ragnamok_global_styles_updated', [$this->cacheStore, 'invalidateAll']);
        add_action('updated_option', [$this, 'maybeInvalidateForOption'], 10, 1);
    }

    public function outputFontPreloads(): void
    {
        if (is_admin() || !(bool) $this->settingsRepository->get('preload_custom_fonts', true)) {
            return;
        }
        foreach ($this->fontStore->compilePreloadLinks() as $link) {
            echo '<link rel="preload" as="font" type="' . esc_attr($link['type']) . '" crossorigin href="' . esc_url($link['href']) . "\" />\n";
        }
    }

    public function maybeInvalidateForOption(string $optionName): void
    {
        if ($optionName === ComponentRepository::OPTION_NAME) {
            $this->cacheStore->invalidateAll();
        }
    }

    /**
     * @param list<array<string, mixed>> $elements
     */
    public function rebuildPostCssCache(int $postId, array $elements): void
    {
        if (get_post_type($postId) === TemplatePostType::POST_TYPE) {
            $this->cacheStore->invalidateAll();
            return;
        }
        $useLayers = (bool) $this->settingsRepository->get('enable_cascade_layers', true);
        // Simulate basic query context flags for conditional templates during REST/admin saves.
        $forcedContext = 'single';
        if (function_exists('get_post_type') && get_post_type($postId) === 'product') {
            $forcedContext = 'product';
        }
        $expanded = $this->collectAggregatedElements($postId, $elements, $forcedContext);
        $this->cacheStore->writeForPost($postId, $expanded, $useLayers);
    }

    public static function baseResetCss(): string
    {
        return '*,*::before,*::after{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;padding:0;-webkit-font-smoothing:antialiased}'
            . '.rgm-skip-link{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}.rgm-skip-link:focus{position:fixed;left:12px;top:12px;width:auto;height:auto;z-index:100000;padding:10px 14px;background:#111419;color:#39ff66;border:1px solid #39ff66;border-radius:6px;text-decoration:none;font-weight:600}'
            . '.rgm-form{display:flex;flex-direction:column;gap:14px;width:100%}'
            . '.rgm-form-group{display:flex;gap:12px;flex-wrap:wrap;width:100%}.rgm-form-group>.rgm-field{flex:1;min-width:180px}'
            . '.rgm-field{display:flex;flex-direction:column;gap:6px;width:100%}'
            . '.rgm-field-label{font-size:13px;font-weight:600}.rgm-field-req{color:#ef4444}'
            . '.rgm-field-control{width:100%;padding:10px 12px;border:1px solid rgba(148,163,184,0.35);border-radius:8px;background:rgba(15,23,42,0.06);color:inherit;font:inherit}'
            . '.rgm-field-control:focus{outline:none;border-color:#3b82f6}'
            . '.rgm-field-check{display:inline-flex;align-items:center;gap:8px;font-size:13.5px;cursor:pointer}'
            . '.rgm-field-radio-list{display:flex;flex-direction:column;gap:6px}'
            . '.rgm-form-submit{padding:11px 20px;border:none;border-radius:8px;background:#2563eb;color:#fff;font:inherit;font-weight:600;cursor:pointer;align-self:flex-start}'
            . '.rgm-form-submit:disabled{opacity:.6;cursor:not-allowed}'
            . '.rgm-form-status{font-size:13px;font-weight:600}.rgm-form-status.is-success{color:#10b981}.rgm-form-status.is-error{color:#ef4444}'
            . '.rgm-divider{border:0;border-top:1px solid rgba(148,163,184,0.35);width:100%;margin:16px 0}'
            . '.rgm-divider--text{border:0;display:flex;align-items:center;gap:12px}.rgm-divider-line{flex:1;height:1px;background:rgba(148,163,184,0.35)}.rgm-divider-label{font-size:12px;opacity:.75}'
            . '.rgm-icon-box{display:flex;gap:14px;align-items:flex-start;text-decoration:none;color:inherit}.rgm-icon-box__icon{font-size:22px;line-height:1;flex-shrink:0}.rgm-icon-box__title{margin:0 0 4px}.rgm-icon-box__text{margin:0;opacity:.8}'
            . '.rgm-site-logo{display:inline-flex;align-items:center;text-decoration:none;color:inherit;font-weight:700;font-size:1.15rem}'
            . '.rgm-nav-menu__list{list-style:none;margin:0;padding:0;display:flex;gap:20px}.rgm-nav-menu--column{flex-direction:column;gap:10px}.rgm-nav-menu__list a{text-decoration:none;color:inherit}'
            . '.rgm-search{display:flex;gap:8px;width:100%}.rgm-search__input{flex:1;padding:9px 12px;border:1px solid rgba(148,163,184,0.35);border-radius:8px;background:transparent;color:inherit}.rgm-search__btn{padding:9px 16px;border:none;border-radius:8px;background:#2563eb;color:#fff;font-weight:600;cursor:pointer}'
            . '.rgm-breadcrumbs,.rgm-post-meta{font-size:13px;opacity:.8;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.rgm-breadcrumbs a,.rgm-post-meta a{color:inherit;text-decoration:none}'
            . '.rgm-gallery-item{margin:0}.rgm-gallery-item img{width:100%;height:100%;object-fit:cover;display:block;border-radius:8px}'
            . '.rgm-list{margin:0;padding-left:1.25rem;display:flex;flex-direction:column;gap:6px}'
            . '.rgm-pagination .page-numbers{list-style:none;margin:0;padding:0;display:flex;gap:6px;flex-wrap:wrap}.rgm-pagination a,.rgm-pagination span{padding:6px 12px;border-radius:6px;border:1px solid rgba(148,163,184,0.35);text-decoration:none;color:inherit}'
            . '.rgm-back-to-top{padding:8px 14px;border-radius:999px;border:1px solid rgba(148,163,184,0.35);background:transparent;color:inherit;cursor:pointer;font:inherit}';
    }

    public function enqueueFrontendStyles(): void
    {
        $postId = (int) get_queried_object_id();
        $elements = $postId > 0 ? $this->contentRepository->getElements($postId) : [];
        $allElements = $this->collectAggregatedElements($postId, $elements);
        $useLayers = (bool) $this->settingsRepository->get('enable_cascade_layers', true);
        $mode = (string) $this->settingsRepository->get('css_output_mode', 'external');

        $disableGoogleFonts = (bool) $this->settingsRepository->get('disable_google_fonts', false);
        if (!$disableGoogleFonts) {
            $googleFontsUrl = $this->fontStore->compileGoogleFontsUrl();
            if ($googleFontsUrl !== '') {
                wp_enqueue_style('ragnamok-google-fonts', $googleFontsUrl, [], null);
            }
        }

        $fontCss = CssRuleBuilder::stripStyleCloseTags($this->fontStore->compileFontFaceCss());
        if ($fontCss !== '') {
            wp_register_style('ragnamok-fonts', false, [], RAGNAMOK_VERSION);
            wp_enqueue_style('ragnamok-fonts');
            wp_add_inline_style('ragnamok-fonts', $fontCss);
        }

        $baseReset = self::baseResetCss();
        if ($useLayers) {
            $baseReset = '@layer ragnamok-base, ragnamok;@layer ragnamok-base{' . $baseReset . '}';
        }
        wp_register_style('ragnamok-base', false, [], RAGNAMOK_VERSION);
        wp_enqueue_style('ragnamok-base');
        wp_add_inline_style('ragnamok-base', $baseReset);

        $interactiveTypes = ['accordion-nested', 'tabs-nested', 'dropdown', 'toggle', 'offcanvas', 'form', 'back-to-top', 'custom-html', 'code'];
        $needsInteractive = false;
        foreach ($allElements as $el) {
            if (!is_array($el)) {
                continue;
            }
            if (isset($el['name']) && in_array($el['name'], $interactiveTypes, true)) {
                $needsInteractive = true;
                break;
            }
            if (!empty($el['settings']['_interactions']) && is_array($el['settings']['_interactions'])) {
                $needsInteractive = true;
                break;
            }
        }
        if (!$needsInteractive && ThemeKernel::boot()->container()->get(TemplateResolver::class)->resolveActiveTemplateIds('popup', 1) !== []) {
            $needsInteractive = true;
        }
        if ($needsInteractive && is_readable(RAGNAMOK_THEME_DIR . '/dist/assets/interactive.js')) {
            wp_enqueue_script('ragnamok-interactive', RAGNAMOK_THEME_URI . '/dist/assets/interactive.js', [], RAGNAMOK_VERSION, true);
        }

        $isDynamicNonSingular = is_404() || is_search() || is_archive() || is_home();
        if ($mode === 'external' && $postId > 0 && !$isDynamicNonSingular) {
            $url = $this->cacheStore->getCachedUrl($postId);
            if ($url === '') {
                $url = $this->cacheStore->writeForPost($postId, $allElements, $useLayers);
            }
            $path = $this->cacheStore->getCachedPath($postId);
            if ($url !== '' && $path !== '' && is_file($path)) {
                wp_enqueue_style('ragnamok-page-css', $url, [], (string) filemtime($path));
                return;
            }
        }

        $css = CssRuleBuilder::stripStyleCloseTags($this->compiler->compilePage($allElements, $useLayers));
        if ($css !== '') {
            wp_register_style('ragnamok-inline-css', false, [], RAGNAMOK_VERSION);
            wp_enqueue_style('ragnamok-inline-css');
            wp_add_inline_style('ragnamok-inline-css', $css);
        }
    }

    /**
     * Collect page elements together with active header/footer/context templates
     * and any recursively embedded TemplateElement / Reusable Component trees.
     *
     * @param list<array<string, mixed>> $pageElements
     * @return list<array<string, mixed>>
     */
    private function collectAggregatedElements(int $postId, array $pageElements, ?string $forcedContext = null): array
    {
        $container = ThemeKernel::boot()->container();
        $templateResolver = $container->get(TemplateResolver::class);
        $componentRepo = $container->get(ComponentRepository::class);
        $propResolver = $container->get(ComponentPropertyResolver::class);

        $visitedTemplates = [];
        if ($postId > 0) {
            $visitedTemplates[$postId] = true;
        }
        $visitedComponents = [];

        $seed = [];
        $contexts = ['header', 'footer'];
        if ($forcedContext !== null && $forcedContext !== '') {
            $contexts[] = $forcedContext;
            if ($forcedContext === 'single' && function_exists('get_post_type') && get_post_type($postId) === 'page') {
                $contexts[] = 'page';
            }
        } elseif (function_exists('is_404') && is_404()) {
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
            $contexts[] = is_page() ? 'page' : 'single';
            if (is_page()) {
                $contexts[] = 'single';
            }
        }

        // During REST saves, is_front_page()/is_singular() are false; match active templates via the post's context.
        $isRestSave = $forcedContext !== null && $forcedContext !== '';
        $frontPageId = function_exists('get_option') ? (int) get_option('page_on_front', 0) : 0;
        foreach ($contexts as $ctx) {
            $tplId = $isRestSave
                ? $templateResolver->resolveTemplateIdForPost($ctx, $postId, $frontPageId)
                : $templateResolver->resolveActiveTemplateId($ctx);
            if ($tplId > 0 && !isset($visitedTemplates[$tplId])) {
                $visitedTemplates[$tplId] = true;
                $seed = array_merge($seed, $this->contentRepository->getElements($tplId));
            }
        }

        // Aggregate active popup template elements so popup CSS is present on the page (P0-5).
        $popupIds = $isRestSave
            ? $templateResolver->resolveTemplateIdsForPost('popup', $postId, $frontPageId)
            : $templateResolver->resolveActiveTemplateIds('popup');
        foreach ($popupIds as $popupId) {
            if ($popupId > 0 && !isset($visitedTemplates[$popupId])) {
                $visitedTemplates[$popupId] = true;
                $seed = array_merge($seed, $this->contentRepository->getElements($popupId));
            }
        }

        $seed = array_merge($seed, $pageElements);
        $collected = [];
        $this->expandReferences($seed, $componentRepo, $propResolver, $visitedTemplates, $visitedComponents, $collected, false, [], []);
        return $collected;
    }

    /**
     * @param list<array<string, mixed>> $elements
     * @param array<int, bool> $visitedTemplates
     * @param array<string, bool> $visitedComponents
     * @param list<array<string, mixed>> $collected
     * @param array<string, mixed> $componentProps
     * @param list<array<string, mixed>> $componentPropDefs
     */
    private function expandReferences(
        array $elements,
        ComponentRepository $componentRepo,
        ComponentPropertyResolver $propResolver,
        array &$visitedTemplates,
        array &$visitedComponents,
        array &$collected,
        bool $insideComponent = false,
        array $componentProps = [],
        array $componentPropDefs = [],
    ): void {
        foreach ($elements as $el) {
            if (!is_array($el)) {
                continue;
            }
            $settings = isset($el['settings']) && is_array($el['settings']) ? $el['settings'] : [];
            if ($insideComponent) {
                $settings = $propResolver->resolve($settings, $componentProps, $componentPropDefs);
                $settings['_useDataIdSelector'] = true;
                $el['settings'] = $settings;
            }
            $collected[] = $el;
            $name = isset($el['name']) && is_string($el['name']) ? $el['name'] : '';

            if ($name === 'template') {
                $tplId = isset($settings['template_id']) ? absint($settings['template_id']) : 0;
                if ($tplId > 0 && !isset($visitedTemplates[$tplId])) {
                    $visitedTemplates[$tplId] = true;
                    $nested = $this->contentRepository->getElements($tplId);
                    $this->expandReferences($nested, $componentRepo, $propResolver, $visitedTemplates, $visitedComponents, $collected, false, [], []);
                }
            } elseif ($name === 'component') {
                $cmpId = isset($settings['component_id']) && is_string($settings['component_id']) ? $settings['component_id'] : '';
                if ($cmpId !== '' && !isset($visitedComponents[$cmpId])) {
                    $visitedComponents[$cmpId] = true;
                    $component = $componentRepo->find($cmpId);
                    if (is_array($component) && isset($component['elements']) && is_array($component['elements'])) {
                        $instanceProps = isset($settings['props']) && is_array($settings['props']) ? $settings['props'] : [];
                        $propDefs = isset($component['properties']) && is_array($component['properties']) ? array_values($component['properties']) : [];
                        $this->expandReferences(array_values($component['elements']), $componentRepo, $propResolver, $visitedTemplates, $visitedComponents, $collected, true, $instanceProps, $propDefs);
                    }
                }
            }
        }
    }
}
