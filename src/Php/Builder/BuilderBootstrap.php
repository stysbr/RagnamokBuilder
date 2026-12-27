<?php
declare(strict_types=1);

namespace Ragnamok\Builder;

if (!defined('ABSPATH')) {
    exit;
}

use Ragnamok\Abilities\StyleAbilities;
use Ragnamok\Admin\SettingsRepository;
use Ragnamok\Components\ComponentRepository;
use Ragnamok\Core\CapabilityManager;
use Ragnamok\Core\ThemeKernel;
use Ragnamok\Elements\ElementRegistry;
use Ragnamok\Motion\TimelineRepository;
use Ragnamok\Personality\JokeCacheService;
use Ragnamok\Rest\BuilderToolsController;
use Ragnamok\Storage\PageContentRepository;
use Ragnamok\Storage\PageSettingsRepository;
use WP_Admin_Bar;
use WP_Post;

final class BuilderBootstrap
{
    public const QUERY_VAR = 'ragnamok';

    public function __construct(
        private readonly PageContentRepository $contentRepository,
        private readonly ElementRegistry $elementRegistry,
        private readonly StyleAbilities $styleAbilities,
    ) {
    }

    public function register(): void
    {
        add_action('template_redirect', [$this, 'maybeRenderBuilder']);
        add_filter('page_row_actions', [$this, 'addRowAction'], 10, 2);
        add_filter('post_row_actions', [$this, 'addRowAction'], 10, 2);
        add_action('admin_bar_menu', [$this, 'addAdminBarButton'], 80);
        add_action('add_meta_boxes', [$this, 'addEditorMetaBox']);
    }

    public static function builderUrl(int $postId): string
    {
        return add_query_arg(
            [self::QUERY_VAR => 'run', 'post_id' => $postId],
            home_url('/')
        );
    }

    /**
     * @param array<string, string> $actions
     * @return array<string, string>
     */
    public function addRowAction(array $actions, WP_Post $post): array
    {
        if (!CapabilityManager::currentUserCan(CapabilityManager::CAP_USE_BUILDER) || !current_user_can('edit_post', $post->ID)) {
            return $actions;
        }

        $url = self::builderUrl((int) $post->ID);
        $actions['ragnamok_edit'] = '<a href="' . esc_url($url) . '"><strong>' . esc_html__('Edit with Ragnamok', 'ragnamok') . '</strong></a>';
        return $actions;
    }

    public function addAdminBarButton(WP_Admin_Bar $adminBar): void
    {
        if (is_admin() || !is_singular()) {
            return;
        }

        if (!CapabilityManager::currentUserCan(CapabilityManager::CAP_USE_BUILDER)) {
            return;
        }

        $postId = (int) get_queried_object_id();
        if ($postId <= 0 || !current_user_can('edit_post', $postId)) {
            return;
        }

        // Only show "Edit with Ragnamok" on pages actually built with Ragnamok.
        if ($this->contentRepository->getElements($postId) === []) {
            return;
        }

        $adminBar->add_node([
            'id' => 'ragnamok-edit-builder',
            'title' => __('Edit with Ragnamok', 'ragnamok'),
            'href' => self::builderUrl($postId),
        ]);
    }

    public function addEditorMetaBox(): void
    {
        if (!CapabilityManager::currentUserCan(CapabilityManager::CAP_USE_BUILDER)) {
            return;
        }

        $configuredPostTypes = ThemeKernel::boot()->container()->get(SettingsRepository::class)->get('post_types', ['page', 'post']);
        $screens = is_array($configuredPostTypes) ? array_values(array_filter(array_map('sanitize_key', $configuredPostTypes))) : ['page', 'post'];
        if (!in_array('ragnamok_template', $screens, true)) {
            $screens[] = 'ragnamok_template';
        }

        add_meta_box(
            'ragnamok-builder-launch',
            __('Ragnamok Visual Builder', 'ragnamok'),
            function (WP_Post $post): void {
                $url = self::builderUrl((int) $post->ID);
                echo '<p><a class="button button-primary button-large" style="width:100%;text-align:center;" href="' . esc_url($url) . '">';
                echo esc_html__('Edit with Ragnamok Builder', 'ragnamok');
                echo '</a></p>';
            },
            $screens,
            'side',
            'high'
        );
    }

    public function maybeRenderBuilder(): void
    {
        $rgmParam = isset($_GET[self::QUERY_VAR]) && is_string($_GET[self::QUERY_VAR])
            ? sanitize_key((string) wp_unslash($_GET[self::QUERY_VAR]))
            : '';
        if ($rgmParam !== 'run') {
            return;
        }

        if (!CapabilityManager::currentUserCan(CapabilityManager::CAP_USE_BUILDER)) {
            wp_die(esc_html__('You do not have permission to use Ragnamok Builder.', 'ragnamok'), 403);
        }

        $postId = isset($_GET['post_id']) ? absint(wp_unslash($_GET['post_id'])) : (int) get_queried_object_id();
        if ($postId <= 0) {
            $pages = get_posts(['post_type' => 'page', 'posts_per_page' => 1, 'fields' => 'ids']);
            $postId = isset($pages[0]) ? (int) $pages[0] : 0;
        }

        if ($postId > 0 && !current_user_can('edit_post', $postId)) {
            wp_die(esc_html__('You do not have permission to edit this post.', 'ragnamok'), 403);
        }

        $clientModeSetting = (bool) ThemeKernel::boot()->container()->get(SettingsRepository::class)->get('client_mode_enabled', false);
        $modeParam = isset($_GET['mode']) && is_string($_GET['mode'])
            ? sanitize_key((string) wp_unslash($_GET['mode']))
            : '';
        $clientMode = $clientModeSetting || $modeParam === 'client';
        $jokesService = !$clientMode ? ThemeKernel::boot()->container()->get(JokeCacheService::class) : null;
        $cachedJokes = $jokesService ? $jokesService->getCachedJokes() : [];
        $jokesNeedsRefresh = $jokesService ? $jokesService->needsRefresh() : false;

        $bootData = [
            'pageId' => $postId,
            'pageTitle' => $postId > 0 ? get_the_title($postId) : 'Untitled',
            'adminUrl' => esc_url_raw(admin_url()),
            'viewUrl' => esc_url_raw($postId > 0 ? (get_permalink($postId) ?: home_url('/')) : home_url('/')),
            'restUrl' => esc_url_raw(rest_url('ragnamok/v1')),
            'nonce' => wp_create_nonce('wp_rest'),
            'elements' => $postId > 0 ? $this->contentRepository->getElements($postId) : [],
            'schemas' => $this->elementRegistry->schemas(),
            'globalStyles' => $this->styleAbilities->getGlobalStyles(),
            'timelines' => $postId > 0 ? (new TimelineRepository())->getForPost($postId) : [],
            'components' => ThemeKernel::boot()->container()->get(ComponentRepository::class)->getAll(),
            'cptSchema' => BuilderToolsController::collectCptSchema(),
            'pageSettings' => $postId > 0 ? ThemeKernel::boot()->container()->get(PageSettingsRepository::class)->get($postId) : [],
            'canUnfilteredHtml' => current_user_can('unfiltered_html'),
            'clientMode' => $clientMode,
            'clientModeLocked' => $clientModeSetting,
            'jokes' => $cachedJokes,
            'jokesNeedsRefresh' => $jokesNeedsRefresh,
        ];

        $this->renderShellHtml($bootData);
        exit;
    }

    /**
     * @param array<string, mixed> $bootData
     */
    private function renderShellHtml(array $bootData): void
    {
        header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
        $jsFile = RAGNAMOK_THEME_DIR . '/dist/assets/editor-shell.js';
        $jsVer = is_readable($jsFile) ? (string) filemtime($jsFile) : RAGNAMOK_VERSION;
        $cssFiles = $this->collectEntryStylesheets('src/Editor/shell/main.tsx', [
            'assets/editor-shell.css',
            'assets/global-styles.css',
        ]);

        $hasMedia = function_exists('wp_enqueue_media');
        if ($hasMedia) {
            if (!function_exists('wp_print_media_templates')) {
                require_once ABSPATH . WPINC . '/media-template.php';
            }
            wp_enqueue_media(['post' => isset($bootData['pageId']) ? (int) $bootData['pageId'] : 0]);
        }

        echo '<!doctype html><html lang="en"><head><meta charset="utf-8">';
        echo '<meta name="viewport" content="width=device-width, initial-scale=1">';
        echo '<title>Ragnamok Builder — ' . esc_html((string) $bootData['pageTitle']) . '</title>';
        echo '<link rel="icon" type="image/svg+xml" href="' . esc_url(RAGNAMOK_THEME_URI . '/assets/brand/ragnamok-mark.svg') . '">';
        echo '<style id="rgm-preloader-css">'
            . 'html,body.rgm-ed-body{margin:0;background:#0a0c0e;overflow:hidden;}'
            . '#rgm-builder-preloader{position:fixed;inset:0;z-index:999999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:radial-gradient(640px 360px at 50% 42%,rgba(57,255,102,.08),transparent 70%),#0a0c0e;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;transition:opacity .28s cubic-bezier(.22,1,.36,1),transform .28s cubic-bezier(.22,1,.36,1);will-change:opacity,transform;}'
            . '#rgm-builder-preloader.is-done{opacity:0;transform:scale(1.018);pointer-events:none;}'
            . '.rgm-pre-mark{width:56px;height:56px;filter:drop-shadow(0 10px 28px rgba(0,0,0,.55));animation:rgmPreFloat 1.8s ease-in-out infinite;}'
            . '.rgm-pre-cursor{animation:rgmPreBlink 1.05s steps(2,end) infinite;}'
            . '.rgm-pre-meta{display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;}'
            . '.rgm-pre-title{font-size:14px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#f4f4f5;}'
            . '.rgm-pre-joke{font-size:11.5px;color:#6b7280;max-width:440px;line-height:1.45;font-style:italic;margin-top:2px;padding:0 16px;}'
            . '.rgm-pre-bar{width:168px;height:2px;border-radius:999px;background:rgba(255,255,255,.08);overflow:hidden;position:relative;}'
            . '.rgm-pre-bar::after{content:"";position:absolute;inset:0;width:45%;border-radius:999px;background:linear-gradient(90deg,transparent,#39ff66,transparent);animation:rgmPreSlide 1.15s cubic-bezier(.4,0,.2,1) infinite;}'
            . '@keyframes rgmPreSlide{0%{transform:translateX(-110%);}100%{transform:translateX(260%);}}'
            . '@keyframes rgmPreBlink{0%,100%{opacity:1;}50%{opacity:.22;}}'
            . '@keyframes rgmPreFloat{0%,100%{transform:translateY(0);}50%{transform:translateY(-3px);}}'
            . '@media (prefers-reduced-motion:reduce){.rgm-pre-mark,.rgm-pre-cursor,.rgm-pre-bar::after{animation:none;}#rgm-builder-preloader{transition:none;}}'
            . '</style>';
        if ($hasMedia && function_exists('wp_print_styles')) {
            wp_print_styles(['dashicons', 'buttons', 'media-views', 'imgareaselect']);
        }
        foreach ($cssFiles as $relPath) {
            $absPath = RAGNAMOK_THEME_DIR . '/dist/' . ltrim($relPath, '/');
            if (is_readable($absPath)) {
                $ver = (string) filemtime($absPath);
                echo '<link rel="stylesheet" href="' . esc_url(RAGNAMOK_THEME_URI . '/dist/' . ltrim($relPath, '/')) . '?v=' . esc_attr($ver) . '">';
            }
        }
        $isClient = !empty($bootData['clientMode']);
        $preJoke = '';
        if (!$isClient && !empty($bootData['jokes']) && is_array($bootData['jokes'])) {
            $list = array_values(array_filter($bootData['jokes'], 'is_string'));
            if ($list !== []) {
                $preJoke = $list[function_exists('wp_rand') ? wp_rand(0, count($list) - 1) : array_rand($list)];
            }
        }
        echo '</head><body class="rgm-ed-body">';
        echo '<div id="rgm-builder-preloader" role="status" aria-live="polite" aria-busy="true">'
            . '<svg class="rgm-pre-mark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">'
            . '<rect x="2" y="2" width="60" height="60" rx="14" fill="#0A0C0E" stroke="#2B313C" stroke-width="2.5"/>'
            . '<path d="M16 45V19h13.2c5.9 0 9.6 3.1 9.6 8.3 0 4.1-2.2 6.8-5.9 7.8L40 45h-6.8l-6.1-10.2h-4.7V45H16zm6.4-15.4h6.3c2.7 0 4.3-1.2 4.3-3.4 0-2.1-1.6-3.3-4.3-3.3h-6.3v6.7z" fill="#F4F4F5"/>'
            . '<rect class="rgm-pre-cursor" x="41.5" y="39.2" width="9.5" height="5.8" rx="1.6" fill="#39FF66"/>'
            . '</svg>'
            . '<div class="rgm-pre-meta">'
            . '<span class="rgm-pre-title">RAGNAMOK</span>'
            . ($preJoke !== '' ? '<span class="rgm-pre-joke">' . esc_html($preJoke) . '</span>' : '')
            . '</div>'
            . '<div class="rgm-pre-bar" aria-hidden="true"></div>'
            . '</div>';
        echo '<div id="ragnamok-editor-root" data-boot="' . esc_attr((string) wp_json_encode($bootData)) . '"></div>';
        if ($hasMedia) {
            if (function_exists('wp_print_scripts')) {
                wp_print_scripts(['jquery', 'underscore', 'backbone', 'wp-util', 'wp-backbone', 'media-models', 'wp-plupload', 'media-views', 'media-editor', 'media-audiovideo', 'mce-view', 'imgareaselect', 'image-edit']);
            }
            if (function_exists('wp_print_media_templates')) {
                wp_print_media_templates();
            }
        }
        if (is_readable($jsFile)) {
            echo '<script type="module" src="' . esc_url(RAGNAMOK_THEME_URI . '/dist/assets/editor-shell.js') . '?v=' . esc_attr($jsVer) . '"></script>';
        }
        echo '</body></html>';
    }

    /**
     * Collect all CSS assets for a Vite entry and its imported chunks from dist/.vite/manifest.json.
     *
     * @param list<string> $fallback
     * @return list<string>
     */
    private function collectEntryStylesheets(string $entryKey, array $fallback): array
    {
        $manifestPath = RAGNAMOK_THEME_DIR . '/dist/.vite/manifest.json';
        if (!is_readable($manifestPath)) {
            return $fallback;
        }

        $raw = file_get_contents($manifestPath);
        $manifest = is_string($raw) ? json_decode($raw, true) : null;
        if (!is_array($manifest) || !isset($manifest[$entryKey]) || !is_array($manifest[$entryKey])) {
            return $fallback;
        }

        $stylesheets = [];
        $visited = [];
        $walk = static function (string $key) use (&$walk, $manifest, &$stylesheets, &$visited): void {
            if (isset($visited[$key]) || !isset($manifest[$key]) || !is_array($manifest[$key])) {
                return;
            }
            $visited[$key] = true;
            $chunk = $manifest[$key];
            if (!empty($chunk['imports']) && is_array($chunk['imports'])) {
                foreach ($chunk['imports'] as $importKey) {
                    if (is_string($importKey)) {
                        $walk($importKey);
                    }
                }
            }
            if (!empty($chunk['css']) && is_array($chunk['css'])) {
                foreach ($chunk['css'] as $cssPath) {
                    if (is_string($cssPath) && !in_array($cssPath, $stylesheets, true)) {
                        $stylesheets[] = $cssPath;
                    }
                }
            }
        };

        $walk($entryKey);
        return $stylesheets !== [] ? $stylesheets : $fallback;
    }
}
