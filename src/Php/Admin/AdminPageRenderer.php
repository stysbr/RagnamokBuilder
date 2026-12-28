<?php
declare(strict_types=1);

namespace Ragnamox\Admin;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Builder\BuilderBootstrap;
use Ragnamox\Core\SystemInfoService;
use Ragnamox\Core\ThemeKernel;
use Ragnamox\Personality\JokeCacheService;
use Ragnamox\Rest\AdminToolsController;
use Ragnamox\Templates\TemplatePostType;

final class AdminPageRenderer
{
    public function __construct(
        private readonly SettingsRepository $settingsRepository,
        private readonly SystemInfoService $systemInfoService,
        private readonly AdminToolsController $toolsController,
    ) {
    }

    public function render(): void
    {
        $this->renderScreen('settings');
    }

    public function renderDashboard(): void
    {
        $this->renderScreen('dashboard');
    }

    public function renderSubmissions(): void
    {
        $this->renderScreen('submissions');
    }

    public function renderSettings(): void
    {
        $this->renderScreen('settings');
    }

    public function renderTools(): void
    {
        $this->renderScreen('tools');
    }

    private function renderScreen(string $screen): void
    {
        $isAdmin = current_user_can('manage_options');
        $clientModeEnabled = (bool) $this->settingsRepository->get('client_mode_enabled', false);
        $joke = '';
        $jokesNeedsRefresh = false;
        if (!$clientModeEnabled && $screen === 'dashboard') {
            $jokeService = ThemeKernel::boot()->container()->get(JokeCacheService::class);
            $joke = $jokeService->getRandomJoke();
            $jokesNeedsRefresh = $jokeService->needsRefresh();
        }
        $stats = $this->toolsController->collectStats();
        if (!$isAdmin) {
            $stats['submissions_count'] = 0;
        }
        $bootData = [
            'screen' => $screen,
            'restUrl' => esc_url_raw(rest_url('ragnamox/v1')),
            'nonce' => wp_create_nonce('wp_rest'),
            'settings' => $isAdmin ? $this->settingsRepository->getPublicView() : (object) [],
            'systemInfo' => $isAdmin ? $this->systemInfoService->collect() : (object) [],
            'availablePostTypes' => $this->getSelectablePostTypes(),
            'stats' => $stats,
            'seoPlugin' => $isAdmin ? (string) ($stats['seo_plugin_active'] ?? '') : '',
            'brandMarkUrl' => esc_url_raw(RAGNAMOX_THEME_URI . '/assets/brand/ragnamox-mark.svg'),
            'clientModeEnabled' => $clientModeEnabled,
            'joke' => $joke,
            'jokesNeedsRefresh' => $jokesNeedsRefresh,
            'adminUrls' => [
                'dashboard' => admin_url('admin.php?page=' . AdminMenuRegistrar::MENU_SLUG),
                'templates' => admin_url('edit.php?post_type=' . TemplatePostType::POST_TYPE),
                'globalStyles' => admin_url('admin.php?page=' . AdminMenuRegistrar::GLOBAL_STYLES_SLUG),
                'submissions' => admin_url('admin.php?page=' . AdminMenuRegistrar::SUBMISSIONS_SLUG),
                'settings' => admin_url('admin.php?page=' . AdminMenuRegistrar::SETTINGS_SLUG),
                'tools' => admin_url('admin.php?page=' . AdminMenuRegistrar::TOOLS_SLUG),
                'openBuilder' => $this->resolveBuilderUrl(),
                'newPage' => admin_url('post-new.php?post_type=page'),
                'newTemplate' => admin_url('post-new.php?post_type=' . TemplatePostType::POST_TYPE),
            ],
        ];

        echo '<div class="wrap rgmx-admin-wrap">';
        echo '<div id="ragnamox-admin-root" data-boot="' . esc_attr((string) wp_json_encode($bootData)) . '">';
        echo '<p style="margin:12px 0;color:#64748b;font-size:13px;">Loading Ragnamox…</p>';
        echo '</div>';
        echo '</div>';
    }

    private function resolveBuilderUrl(): string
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
        return $targetId > 0
            ? esc_url_raw(BuilderBootstrap::builderUrl($targetId))
            : admin_url('admin.php?page=' . AdminMenuRegistrar::OPEN_BUILDER_SLUG);
    }

    /**
     * @return list<array{slug: string, label: string}>
     */
    private function getSelectablePostTypes(): array
    {
        $objects = get_post_types(['public' => true], 'objects');
        $result = [];

        foreach ($objects as $postType) {
            if ($postType->name === 'attachment') {
                continue;
            }
            $result[] = [
                'slug' => $postType->name,
                'label' => $postType->labels->singular_name ?? $postType->label,
            ];
        }

        return $result;
    }
}
