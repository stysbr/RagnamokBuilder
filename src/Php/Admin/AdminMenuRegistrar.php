<?php
declare(strict_types=1);

namespace Ragnamok\Admin;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Builder\BuilderBootstrap;
use Ragnamok\Core\CapabilityManager;

final class AdminMenuRegistrar
{
    public const MENU_SLUG = 'ragnamok-builder';
    public const GLOBAL_STYLES_SLUG = 'ragnamok-global-styles';
    public const SUBMISSIONS_SLUG = 'ragnamok-submissions';
    public const SETTINGS_SLUG = 'ragnamok-settings';
    public const TOOLS_SLUG = 'ragnamok-tools';
    public const OPEN_BUILDER_SLUG = 'ragnamok-open-builder';

    /** @var list<string> */
    private array $preloadModules = [];

    public function __construct(
        private readonly AdminPageRenderer $pageRenderer,
        private readonly GlobalStylesPageRenderer $globalStylesRenderer,
    ) {
    }

    public function register(): void
    {
        add_action('admin_menu', [$this, 'addMenus']);
        add_action('admin_menu', [$this, 'orderSubmenus'], 999);
        add_action('admin_head', [$this, 'hideSecondarySubmenusCss']);
        add_action('admin_head', [$this, 'renderModulePreloads']);
        add_action('admin_enqueue_scripts', [$this, 'enqueueAssets']);
        add_action('admin_enqueue_scripts', [$this, 'dequeueUnusedCoreAssets'], 99);
        add_filter('script_loader_tag', [$this, 'addModuleType'], 10, 2);
        add_filter('upload_mimes', [$this, 'allowFontUploads']);
        add_filter('wp_check_filetype_and_ext', [$this, 'fixFontFiletype'], 10, 4);
    }

    /**
     * Visually hide secondary submenu items without stripping them from $submenu
     * (keeping them in $submenu ensures user_can_access_admin_page() and page titles keep working).
     */
    public function hideSecondarySubmenusCss(): void
    {
        echo '<style>'
            . '#toplevel_page_' . esc_attr(self::MENU_SLUG) . ' .wp-submenu li:has(a[href*="page=' . esc_attr(self::GLOBAL_STYLES_SLUG) . '"]),'
            . '#toplevel_page_' . esc_attr(self::MENU_SLUG) . ' .wp-submenu li:has(a[href*="page=' . esc_attr(self::TOOLS_SLUG) . '"]),'
            . '#toplevel_page_' . esc_attr(self::MENU_SLUG) . ' .wp-submenu li:has(a[href*="page=' . esc_attr(self::OPEN_BUILDER_SLUG) . '"])'
            . '{display:none!important;}'
            . '</style>';
    }

    /**
     * Guarantee Dashboard is first (and default landing item), followed by Templates, Submissions, and Settings.
     * Keep secondary routes in $submenu so WordPress capability checks keep returning true.
     */
    public function orderSubmenus(): void
    {
        global $submenu;
        if (!isset($submenu[self::MENU_SLUG]) || !is_array($submenu[self::MENU_SLUG])) {
            return;
        }

        $rank = static function (array $item): int {
            $slug = (string) ($item[2] ?? '');
            return match (true) {
                $slug === self::MENU_SLUG => 10,
                str_contains($slug, 'ragnamok_template') => 20,
                $slug === self::SUBMISSIONS_SLUG => 30,
                $slug === self::SETTINGS_SLUG => 40,
                default => 90,
            };
        };

        $items = array_values($submenu[self::MENU_SLUG]);
        usort($items, static fn(array $a, array $b): int => $rank($a) <=> $rank($b));
        $submenu[self::MENU_SLUG] = $items;
    }

    public function addMenus(): void
    {
        add_menu_page(
            __('Ragnamok Builder', 'ragnamok'),
            __('Ragnamok', 'ragnamok'),
            'edit_pages',
            self::MENU_SLUG,
            [$this->pageRenderer, 'renderDashboard'],
            $this->getMenuIconDataUri(),
            59
        );

        add_submenu_page(
            self::MENU_SLUG,
            __('Dashboard', 'ragnamok'),
            __('Dashboard', 'ragnamok'),
            'edit_pages',
            self::MENU_SLUG,
            [$this->pageRenderer, 'renderDashboard']
        );

        // Templates CPT attaches itself automatically via show_in_menu => 'ragnamok-builder'.

        add_submenu_page(
            self::MENU_SLUG,
            __('Form Submissions', 'ragnamok'),
            __('Submissions', 'ragnamok'),
            'manage_options',
            self::SUBMISSIONS_SLUG,
            [$this->pageRenderer, 'renderSubmissions']
        );

        add_submenu_page(
            self::MENU_SLUG,
            __('Settings', 'ragnamok'),
            __('Settings', 'ragnamok'),
            'manage_options',
            self::SETTINGS_SLUG,
            [$this->pageRenderer, 'renderSettings']
        );

        // Register under MENU_SLUG so WordPress resolves parent highlight and non-null page titles,
        // then visually hide secondary items with CSS in hideSecondarySubmenusCss().
        $hiddenPages = [
            [
                'slug' => self::GLOBAL_STYLES_SLUG,
                'title' => __('Global Styles', 'ragnamok'),
                'cap' => CapabilityManager::CAP_EDIT_GLOBAL_STYLES,
                'cb' => [$this->globalStylesRenderer, 'render'],
            ],
            [
                'slug' => self::TOOLS_SLUG,
                'title' => __('Tools', 'ragnamok'),
                'cap' => 'manage_options',
                'cb' => [$this->pageRenderer, 'renderTools'],
            ],
            [
                'slug' => self::OPEN_BUILDER_SLUG,
                'title' => __('Open Visual Builder', 'ragnamok'),
                'cap' => 'edit_pages',
                'cb' => [$this, 'redirectToBuilder'],
            ],
        ];

        foreach ($hiddenPages as $hp) {
            $hook = add_submenu_page(
                self::MENU_SLUG,
                $hp['title'],
                $hp['title'],
                $hp['cap'],
                $hp['slug'],
                $hp['cb']
            );
            if (is_string($hook) && $hook !== '') {
                $pageTitle = $hp['title'];
                add_action('load-' . $hook, static function () use ($pageTitle): void {
                    global $title;
                    $title = $pageTitle;
                });
            }
        }
    }

    private function getMenuIconDataUri(): string
    {
        $markPath = RAGNAMOK_THEME_DIR . '/assets/brand/ragnamok-mark.svg';
        if (is_readable($markPath)) {
            $raw = file_get_contents($markPath);
            if (is_string($raw) && $raw !== '') {
                return 'data:image/svg+xml;base64,' . base64_encode($raw);
            }
        }

        $svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">'
            . '<rect x="2" y="2" width="60" height="60" rx="14" fill="#0A0C0E" stroke="#272B33" stroke-width="2.5"/>'
            . '<path d="M16 45V19h13.2c5.9 0 9.6 3.1 9.6 8.3 0 4.1-2.2 6.8-5.9 7.8L40 45h-6.8l-6.1-10.2h-4.7V45H16zm6.4-15.4h6.3c2.7 0 4.3-1.2 4.3-3.4 0-2.1-1.6-3.3-4.3-3.3h-6.3v6.7z" fill="#F4F4F5"/>'
            . '<rect x="41.5" y="39.2" width="9.5" height="5.8" rx="1.6" fill="#39FF66"/>'
            . '</svg>';

        return 'data:image/svg+xml;base64,' . base64_encode($svg);
    }

    public function redirectToBuilder(): void
    {
        $targetId = (int) get_option('page_on_front');
        if ($targetId <= 0) {
            $pages = get_posts([
                'post_type' => 'page',
                'post_status' => ['publish', 'draft'],
                'posts_per_page' => 1,
                'orderby' => 'ID',
                'order' => 'ASC',
                'fields' => 'ids',
            ]);
            $targetId = isset($pages[0]) ? (int) $pages[0] : 0;
        }

        if ($targetId <= 0) {
            if (!current_user_can('edit_pages')) {
                wp_die(esc_html__('You do not have permission to create a page.', 'ragnamok'), 403);
            }
            $created = wp_insert_post([
                'post_title' => 'Home',
                'post_type' => 'page',
                'post_status' => 'draft',
            ]);
            $targetId = is_int($created) ? $created : 0;
        }

        $url = add_query_arg(
            [BuilderBootstrap::QUERY_VAR => 'run', 'post_id' => $targetId],
            home_url('/')
        );

        echo '<script>window.location.href = ' . wp_json_encode($url, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) . ';</script>';
        echo '<p><a class="button button-primary" href="' . esc_url($url) . '">' . esc_html__('Open Ragnamok Visual Builder', 'ragnamok') . '</a></p>';
    }

    public function enqueueAssets(string $hookSuffix): void
    {
        if (str_contains($hookSuffix, self::GLOBAL_STYLES_SLUG)) {
            if (function_exists('wp_enqueue_media')) {
                wp_enqueue_media();
            }
            $this->enqueueBundle('ragnamok-global-styles', 'global-styles', 'src/GlobalStyles/main.tsx');
            return;
        }

        if ($this->isRagnamokAdminScreen($hookSuffix)) {
            $this->enqueueBundle('ragnamok-admin', 'admin', 'src/Admin/main.tsx');
        }
    }

    /**
     * Allow administrators/designers to upload self-hosted webfont files in the Media Library.
     *
     * @param array<string, string> $mimes
     * @return array<string, string>
     */
    public function allowFontUploads(array $mimes): array
    {
        if (!current_user_can('manage_options') && !CapabilityManager::currentUserCan(CapabilityManager::CAP_EDIT_GLOBAL_STYLES)) {
            return $mimes;
        }

        $mimes['woff2'] = 'font/woff2';
        $mimes['woff'] = 'font/woff';
        $mimes['ttf'] = 'font/ttf';
        $mimes['otf'] = 'font/otf';
        return $mimes;
    }

    /**
     * PHP finfo often reports webfont binaries as application/octet-stream; confirm MIME by extension for privileged uploaders.
     *
     * @param array<string, mixed> $data
     * @param array<string, string>|null $mimes
     * @return array<string, mixed>
     */
    public function fixFontFiletype(array $data, string $file, string $filename, ?array $mimes): array
    {
        if (!empty($data['ext']) && !empty($data['type'])) {
            return $data;
        }
        if (!current_user_can('manage_options') && !CapabilityManager::currentUserCan(CapabilityManager::CAP_EDIT_GLOBAL_STYLES)) {
            return $data;
        }

        $ext = strtolower((string) pathinfo($filename, PATHINFO_EXTENSION));
        $allowed = [
            'woff2' => 'font/woff2',
            'woff' => 'font/woff',
            'ttf' => 'font/ttf',
            'otf' => 'font/otf',
        ];
        if (!isset($allowed[$ext])) {
            return $data;
        }

        return [
            'ext' => $ext,
            'type' => $allowed[$ext],
            'proper_filename' => $data['proper_filename'] ?? false,
        ];
    }

    /**
     * Dequeue heavy WordPress block-editor command palette bundles on Ragnamok's own admin pages
     * where Gutenberg is unused (avoids blocking module hydration on 600KB+ core scripts).
     */
    public function dequeueUnusedCoreAssets(string $hookSuffix): void
    {
        if (!$this->isRagnamokAdminScreen($hookSuffix) && !str_contains($hookSuffix, self::GLOBAL_STYLES_SLUG)) {
            return;
        }

        foreach (['wp-core-commands', 'wp-commands', 'wp-block-editor', 'wp-blocks'] as $handle) {
            wp_dequeue_script($handle);
        }
        foreach (['wp-commands', 'wp-block-editor'] as $styleHandle) {
            wp_dequeue_style($styleHandle);
        }
    }

    public function renderModulePreloads(): void
    {
        foreach ($this->preloadModules as $url) {
            echo '<link rel="modulepreload" href="' . esc_url($url) . '">' . "\n";
        }
    }

    private function isRagnamokAdminScreen(string $hookSuffix): bool
    {
        foreach ([self::MENU_SLUG, self::SUBMISSIONS_SLUG, self::SETTINGS_SLUG, self::TOOLS_SLUG] as $slug) {
            if (str_contains($hookSuffix, $slug)) {
                return true;
            }
        }
        return false;
    }

    private function enqueueBundle(string $handle, string $entry, string $manifestKey): void
    {
        $scriptPath = RAGNAMOK_THEME_DIR . '/dist/assets/' . $entry . '.js';
        if (is_readable($scriptPath)) {
            $scriptVer = (string) filemtime($scriptPath);
            $scriptUrl = RAGNAMOK_THEME_URI . '/dist/assets/' . $entry . '.js';
            wp_enqueue_script($handle, $scriptUrl, [], $scriptVer, true);
            $this->preloadModules[] = add_query_arg('ver', $scriptVer, $scriptUrl);
        }

        $manifestAssets = $this->collectManifestAssets($manifestKey);
        foreach ($manifestAssets['imports'] as $relImport) {
            $abs = RAGNAMOK_THEME_DIR . '/dist/' . ltrim($relImport, '/');
            if (is_readable($abs)) {
                $this->preloadModules[] = RAGNAMOK_THEME_URI . '/dist/' . ltrim($relImport, '/');
            }
        }

        $cssList = $manifestAssets['css'];
        if ($cssList === []) {
            $fallbackRel = 'assets/' . $entry . '.css';
            if (is_readable(RAGNAMOK_THEME_DIR . '/dist/' . $fallbackRel)) {
                $cssList[] = $fallbackRel;
            }
        }

        foreach ($cssList as $idx => $relCss) {
            $absCss = RAGNAMOK_THEME_DIR . '/dist/' . ltrim($relCss, '/');
            if (is_readable($absCss)) {
                wp_enqueue_style(
                    $idx === 0 ? $handle : $handle . '-' . $idx,
                    RAGNAMOK_THEME_URI . '/dist/' . ltrim($relCss, '/'),
                    [],
                    (string) filemtime($absCss)
                );
            }
        }
    }

    /**
     * Collect transitive JS imports and CSS files for a Vite entry from dist/.vite/manifest.json.
     *
     * @return array{imports: list<string>, css: list<string>}
     */
    private function collectManifestAssets(string $entryKey): array
    {
        $manifestPath = RAGNAMOK_THEME_DIR . '/dist/.vite/manifest.json';
        if (!is_readable($manifestPath)) {
            return ['imports' => [], 'css' => []];
        }
        $raw = file_get_contents($manifestPath);
        if (!is_string($raw) || $raw === '') {
            return ['imports' => [], 'css' => []];
        }
        $manifest = json_decode($raw, true);
        if (!is_array($manifest) || !isset($manifest[$entryKey]) || !is_array($manifest[$entryKey])) {
            return ['imports' => [], 'css' => []];
        }

        $imports = [];
        $css = [];
        $visited = [];
        $walk = static function (string $key, bool $isRoot) use (&$walk, &$manifest, &$imports, &$css, &$visited): void {
            if (isset($visited[$key]) || !isset($manifest[$key]) || !is_array($manifest[$key])) {
                return;
            }
            $visited[$key] = true;
            $chunk = $manifest[$key];
            if (!$isRoot && isset($chunk['file']) && is_string($chunk['file'])) {
                $imports[] = $chunk['file'];
            }
            if (isset($chunk['css']) && is_array($chunk['css'])) {
                foreach ($chunk['css'] as $cssFile) {
                    if (is_string($cssFile)) {
                        $css[] = $cssFile;
                    }
                }
            }
            if (isset($chunk['imports']) && is_array($chunk['imports'])) {
                foreach ($chunk['imports'] as $depKey) {
                    if (is_string($depKey)) {
                        $walk($depKey, false);
                    }
                }
            }
        };
        $walk($entryKey, true);

        return [
            'imports' => array_values(array_unique($imports)),
            'css' => array_values(array_unique($css)),
        ];
    }

    public function addModuleType(string $tag, string $handle): string
    {
        $handles = ['ragnamok-admin', 'ragnamok-global-styles', 'ragnamok-gsap-runtime', 'ragnamok-interactive'];
        if (in_array($handle, $handles, true)) {
            $stripped = preg_replace('/\s+type=[\'"][^\'"]*[\'"]/i', '', $tag);
            if ($stripped !== null) {
                return str_replace('<script ', '<script type="module" ', $stripped);
            }
        }

        return $tag;
    }
}
