<?php
declare(strict_types=1);

namespace Ragnamox\Exporter;

if (!defined('ABSPATH')) {
    exit;
}

use Ragnamox\Admin\SettingsRepository;
use Ragnamox\Components\ComponentPropertyResolver;
use Ragnamox\Components\ComponentRepository;
use Ragnamox\Core\ThemeKernel;
use Ragnamox\Motion\GsapConfigSerializer;
use Ragnamox\Motion\TimelineRepository;
use Ragnamox\Rendering\ElementTreeRenderer;
use Ragnamox\Rendering\PageRenderer;
use Ragnamox\Storage\PageContentRepository;
use Ragnamox\Styling\CustomFontStore;
use Ragnamox\Styling\FrontendStyleEnqueuer;
use Ragnamox\Styling\ResponsiveCssCompiler;
use Ragnamox\Templates\TemplateConditionEvaluator;
use Ragnamox\Templates\TemplatePostType;
use Ragnamox\Templates\TemplateResolver;
use ZipArchive;

final class StandaloneThemeCompiler
{
    public function __construct(
        private readonly PageContentRepository $contentRepository,
        private readonly PageRenderer $pageRenderer,
        private readonly ResponsiveCssCompiler $cssCompiler,
    ) {
    }

    /**
     * Compile active pages into a lightweight standalone WordPress theme ZIP without editor/MCP runtime.
     *
     * @param array{name: string, slug: string, author?: string, version?: string} $meta
     * @param list<int> $pageIds
     * @return array{ok: bool, path: string, filename?: string, download_url?: string, error?: string}
     */
    public function buildZip(array $meta, array $pageIds): array
    {
        if (!class_exists(ZipArchive::class)) {
            return ['ok' => false, 'path' => '', 'error' => 'PHP ZipArchive extension is required.'];
        }

        $slug = sanitize_key($meta['slug'] !== '' ? $meta['slug'] : 'ragnamox-export');
        if ($slug === '') {
            $slug = 'ragnamox-export';
        }
        $upload = wp_upload_dir();
        $outDir = trailingslashit($upload['basedir']) . 'ragnamox/exports';
        if (!wp_mkdir_p($outDir) || !is_writable($outDir)) {
            return ['ok' => false, 'path' => '', 'error' => 'Export directory is not writable.'];
        }
        $indexGuard = trailingslashit($outDir) . 'index.php';
        if (!file_exists($indexGuard)) {
            @file_put_contents($indexGuard, "<?php\n// Silence is golden.\n");
        }
        $htaccessGuard = trailingslashit($outDir) . '.htaccess';
        if (!file_exists($htaccessGuard)) {
            @file_put_contents($htaccessGuard, "Options -Indexes\n<IfModule mod_authz_core.c>\n    Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n    Order deny,allow\n    Deny from all\n</IfModule>\n");
        }
        $archiveFile = $slug . '-' . bin2hex(random_bytes(8)) . '.zip';
        $zipPath = trailingslashit($outDir) . $archiveFile;

        $zip = new ZipArchive();
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            return ['ok' => false, 'path' => '', 'error' => 'Failed to open ZIP archive.'];
        }

        $container = ThemeKernel::boot()->container();
        $resolver = $container->get(TemplateResolver::class);
        $componentRepo = $container->get(ComponentRepository::class);
        $fontStore = $container->get(CustomFontStore::class);
        $timelineRepo = $container->get(TimelineRepository::class);
        $gsapSerializer = $container->get(GsapConfigSerializer::class);
        $treeRenderer = $container->get(ElementTreeRenderer::class);
        $dynamicCompiler = new DynamicTemplatePhpCompiler();

        if ($pageIds === []) {
            $publicTypes = function_exists('get_post_types') ? array_values(get_post_types(['public' => true], 'names')) : ['page', 'post'];
            $publicTypes = array_values(array_filter($publicTypes, static fn(string $t): bool => $t !== 'attachment'));
            $found = get_posts([
                'post_type' => $publicTypes,
                'post_status' => ['publish'],
                'posts_per_page' => -1,
                'no_found_rows' => true,
                'update_post_term_cache' => false,
                'fields' => 'ids',
                'meta_key' => '_ragnamox_page_content',
            ]);
            $pageIds = array_map('intval', is_array($found) ? $found : []);
        }

        $allElements = [];
        $allTimelines = [];
        $headerHtml = '';
        $footerHtml = '';
        $headerTplId = $resolver->resolveActiveTemplateId('header');
        if ($headerTplId > 0) {
            $allElements = array_merge($allElements, $this->contentRepository->getElements($headerTplId));
            $allTimelines = array_merge($allTimelines, $timelineRepo->getForPost($headerTplId));
            $headerHtml = $this->neutralizePhp($this->pageRenderer->renderPost($headerTplId));
        }
        $footerTplId = $resolver->resolveActiveTemplateId('footer');
        if ($footerTplId > 0) {
            $allElements = array_merge($allElements, $this->contentRepository->getElements($footerTplId));
            $allTimelines = array_merge($allTimelines, $timelineRepo->getForPost($footerTplId));
            $footerHtml = $this->neutralizePhp($this->pageRenderer->renderPost($footerTplId));
        }

        $popupsHtml = '';
        $popupPosts = get_posts([
            'post_type' => TemplatePostType::POST_TYPE,
            'post_status' => 'publish',
            'posts_per_page' => -1,
            'no_found_rows' => true,
            'meta_key' => TemplatePostType::META_TYPE,
            'meta_value' => 'popup',
        ]);
        foreach ($popupPosts as $popupPost) {
            $pid = (int) $popupPost->ID;
            $allElements = array_merge($allElements, $this->contentRepository->getElements($pid));
            $allTimelines = array_merge($allTimelines, $timelineRepo->getForPost($pid));
            $cfg = TemplateConditionEvaluator::decodeConditions(get_post_meta($pid, TemplatePostType::META_CONDITIONS, true));
            $trigger = isset($cfg['popup_trigger']) && is_string($cfg['popup_trigger']) ? $cfg['popup_trigger'] : 'click';
            $triggerVal = isset($cfg['popup_value']) && is_scalar($cfg['popup_value']) ? (string) $cfg['popup_value'] : '';
            $pHtml = $this->neutralizePhp($this->pageRenderer->renderPost($pid));
            if ($pHtml !== '') {
                $popupsHtml .= sprintf(
                    '<div id="rgmx-popup-%d" class="rgmx-popup-backdrop" data-rgmx-popup="true" data-rgmx-popup-trigger="%s" data-rgmx-popup-value="%s" aria-hidden="true"><div class="rgmx-popup-dialog" role="dialog" aria-modal="true"><button type="button" class="rgmx-popup-close" data-rgmx-popup-close="true" aria-label="Close popup">&times;</button>%s</div></div>',
                    $pid,
                    esc_attr($trigger),
                    esc_attr($triggerVal),
                    $pHtml
                );
            }
        }

        foreach ($pageIds as $postId) {
            $safeId = absint($postId);
            if ($safeId <= 0) {
                continue;
            }
            $elements = $this->contentRepository->getElements($safeId);
            $allElements = array_merge($allElements, $elements);
            $allTimelines = array_merge($allTimelines, $timelineRepo->getForPost($safeId));
            $safeHtml = $this->neutralizePhp($this->pageRenderer->renderPost($safeId));
            $templateBody = "<?php if (!defined('ABSPATH')) exit; get_header(); ?>\n<main id=\"main\" class=\"rgmx-main\">\n" . $safeHtml . "\n</main>\n<?php get_footer(); ?>\n";
            $postType = (string) get_post_type($safeId);
            if ($postType === '' || $postType === TemplatePostType::POST_TYPE) {
                continue;
            }
            $postSlug = sanitize_file_name((string) get_post_field('post_name', $safeId));
            $postStatus = (string) get_post_status($safeId);
            if ($postType === 'page') {
                $filename = 'page-' . $safeId . '.php';
            } else {
                $safeType = sanitize_key($postType);
                if ($postSlug !== '') {
                    $filename = 'single-' . $safeType . '-' . $postSlug . '.php';
                } elseif ($postStatus === 'publish') {
                    $filename = 'single-' . $safeType . '.php';
                } else {
                    continue;
                }
            }
            $zip->addFromString($slug . '/' . $filename, $templateBody);
        }

        // Export CPT single-{cpt}.php and archive-{cpt}.php templates if defined
        $cptTemplates = get_posts([
            'post_type' => TemplatePostType::POST_TYPE,
            'post_status' => 'publish',
            'posts_per_page' => -1,
            'no_found_rows' => true,
            'orderby' => 'menu_order date',
            'order' => 'ASC',
            'meta_query' => [
                [
                    'key' => TemplatePostType::META_TYPE,
                    'value' => ['single', 'archive'],
                    'compare' => 'IN',
                ],
            ],
        ]);
        foreach ($cptTemplates as $tplPost) {
            $tid = (int) $tplPost->ID;
            $tplType = (string) get_post_meta($tid, TemplatePostType::META_TYPE, true);
            if ($tplType !== 'single' && $tplType !== 'archive') {
                continue;
            }
            $rules = TemplateConditionEvaluator::decodeConditions(get_post_meta($tid, TemplatePostType::META_CONDITIONS, true));
            $tplElements = $this->contentRepository->getElements($tid);
            $allElements = array_merge($allElements, $tplElements);
            $allTimelines = array_merge($allTimelines, $timelineRepo->getForPost($tid));
            $loopVisitedTpls = [$tid => true];
            $loopVisitedCmps = [];
            $wrapInLoop = $tplType === 'single' || !$this->containsLoopNode($tplElements, $componentRepo, $loopVisitedTpls, $loopVisitedCmps);
            $tplHtml = $dynamicCompiler->compile($treeRenderer, $tplElements, $wrapInLoop);
            if ($tplHtml === '') {
                continue;
            }
            $tplBody = "<?php if (!defined('ABSPATH')) exit; get_header(); ?>\n<main id=\"main\" class=\"rgmx-main\">\n" . $tplHtml . "\n</main>\n<?php get_footer(); ?>\n";
            $expectedMain = $tplType === 'single' ? 'singular' : 'archive';
            foreach (TemplateConditionEvaluator::extractRules($rules) as $rule) {
                if (
                    !is_array($rule)
                    || ($rule['mode'] ?? 'include') !== 'include'
                    || ($rule['main'] ?? '') !== $expectedMain
                    || empty($rule['post_type'])
                    || !is_string($rule['post_type'])
                ) {
                    continue;
                }
                $cptSlug = sanitize_key($rule['post_type']);
                if ($cptSlug === '' || $cptSlug === 'post' || $cptSlug === 'page') {
                    continue;
                }
                $zip->addFromString($slug . '/' . $tplType . '-' . $cptSlug . '.php', $tplBody);
            }
        }

        $expandedElements = [];
        $visitedTemplates = [];
        $visitedComponents = [];
        $propResolver = $container->get(ComponentPropertyResolver::class);
        $this->expandReferences($allElements, $componentRepo, $propResolver, $visitedTemplates, $visitedComponents, $expandedElements, false, [], []);

        $settingsRepo = $container->get(SettingsRepository::class);
        $disableGoogleFonts = (bool) $settingsRepo->get('disable_google_fonts', false);
        $preloadFonts = (bool) $settingsRepo->get('preload_custom_fonts', true);
        $googleFontsUrl = $disableGoogleFonts ? '' : $fontStore->compileGoogleFontsUrl();
        $preloadTags = '';
        if ($preloadFonts) {
            foreach ($fontStore->compilePreloadLinks() as $link) {
                $preloadTags .= '<link rel="preload" as="font" type="' . esc_attr($link['type']) . '" crossorigin href="' . esc_url($link['href']) . '" />';
            }
        }
        $enableSkipLinks = (bool) $settingsRepo->get('enable_skip_links', true);
        $skipLinkHtml = $enableSkipLinks ? '<a class="rgmx-skip-link" href="#main">Skip to content</a>' : '';
        $fontCss = $fontStore->compileFontFaceCss();
        $baseReset = "@layer ragnamox-base, ragnamox;\n@layer ragnamox-base{" . FrontendStyleEnqueuer::baseResetCss() . "}\n";
        $popupCss = $popupsHtml !== ''
            ? "\n.rgmx-popup-backdrop{position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.62);display:none;align-items:center;justify-content:center;padding:20px}.rgmx-popup-backdrop.is-open{display:flex}.rgmx-popup-dialog{position:relative;max-width:680px;width:100%;max-height:90vh;overflow:auto;background:#111419;color:#f1f5f9;border-radius:12px;box-shadow:0 24px 64px rgba(0,0,0,.55)}.rgmx-popup-close{position:absolute;top:10px;right:10px;z-index:2;width:30px;height:30px;border-radius:999px;border:none;background:rgba(0,0,0,.55);color:#fff;font-size:18px;cursor:pointer;line-height:1}\n"
            : '';
        $compiledCss = ($fontCss !== '' ? $fontCss . "\n\n" : '')
            . $baseReset
            . $this->cssCompiler->compilePage($expandedElements, true)
            . $popupCss;
        $timelinesJson = $gsapSerializer->serialize($allTimelines);
        (new ThemeZipAssetWriter())->writeShell(
            $zip,
            $slug,
            $meta,
            $compiledCss,
            $googleFontsUrl,
            $preloadTags,
            $skipLinkHtml,
            $headerHtml,
            $footerHtml,
            $popupsHtml,
            $timelinesJson,
        );
        $zip->close();

        $downloadUrl = function_exists('rest_url')
            ? add_query_arg('file', $archiveFile, rest_url('ragnamox/v1/export/standalone-theme/download'))
            : trailingslashit($upload['baseurl']) . 'ragnamox/exports/' . $archiveFile;

        return [
            'ok' => true,
            'path' => $zipPath,
            'filename' => $archiveFile,
            'download_url' => $downloadUrl,
        ];
    }

    private function neutralizePhp(string $html): string
    {
        return DynamicTemplatePhpCompiler::neutralizePhp($html);
    }

    /**
     * @param list<array<string, mixed>> $elements
     * @param array<int, bool> $visitedTemplates
     * @param array<string, bool> $visitedComponents
     */
    private function containsLoopNode(
        array $elements,
        ComponentRepository $componentRepo,
        array &$visitedTemplates,
        array &$visitedComponents,
    ): bool {
        foreach ($elements as $el) {
            if (!is_array($el)) {
                continue;
            }
            $settings = isset($el['settings']) && is_array($el['settings']) ? $el['settings'] : [];
            if (!empty($settings['_hasLoop']) && isset($settings['_query']) && is_array($settings['_query'])) {
                return true;
            }
            $name = isset($el['name']) && is_string($el['name']) ? $el['name'] : '';
            if ($name === 'template') {
                $nestedTplId = isset($settings['template_id']) ? absint($settings['template_id']) : 0;
                if ($nestedTplId > 0 && !isset($visitedTemplates[$nestedTplId])) {
                    $visitedTemplates[$nestedTplId] = true;
                    if ($this->containsLoopNode($this->contentRepository->getElements($nestedTplId), $componentRepo, $visitedTemplates, $visitedComponents)) {
                        return true;
                    }
                }
            } elseif ($name === 'component') {
                $cmpId = isset($settings['component_id']) && is_string($settings['component_id']) ? $settings['component_id'] : '';
                if ($cmpId !== '' && !isset($visitedComponents[$cmpId])) {
                    $visitedComponents[$cmpId] = true;
                    $component = $componentRepo->find($cmpId);
                    if (is_array($component) && isset($component['elements']) && is_array($component['elements'])) {
                        if ($this->containsLoopNode(array_values($component['elements']), $componentRepo, $visitedTemplates, $visitedComponents)) {
                            return true;
                        }
                    }
                }
            }
        }
        return false;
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
