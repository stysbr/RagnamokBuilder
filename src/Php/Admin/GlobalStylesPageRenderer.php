<?php
declare(strict_types=1);

namespace Ragnamox\Admin;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Abilities\StyleAbilities;
use Ragnamox\Builder\BuilderBootstrap;

final class GlobalStylesPageRenderer
{
    public function __construct(
        private readonly StyleAbilities $styleAbilities,
    ) {
    }

    public function render(): void
    {
        $frontId = (int) get_option('page_on_front');
        if ($frontId <= 0) {
            $pages = get_posts(['post_type' => 'page', 'posts_per_page' => 1, 'fields' => 'ids']);
            $frontId = isset($pages[0]) ? (int) $pages[0] : 0;
        }

        $bootData = [
            'restUrl' => esc_url_raw(rest_url('ragnamox/v1')),
            'nonce' => wp_create_nonce('wp_rest'),
            'dashboardUrl' => esc_url_raw(admin_url()),
            'builderUrl' => esc_url_raw($frontId > 0 ? BuilderBootstrap::builderUrl($frontId) : admin_url('admin.php?page=ragnamox-open-builder')),
            'globalStyles' => $this->styleAbilities->getGlobalStyles(),
        ];

        echo '<div class="wrap rgmx-gs-admin-wrap">';
        echo '<div id="ragnamox-global-styles-root" data-boot="' . esc_attr((string) wp_json_encode($bootData)) . '"></div>';
        echo '</div>';
    }
}
