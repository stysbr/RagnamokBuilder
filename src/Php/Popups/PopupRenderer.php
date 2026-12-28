<?php
declare(strict_types=1);

namespace Ragnamox\Popups;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Rendering\PageRenderer;
use Ragnamox\Templates\TemplateConditionEvaluator;
use Ragnamox\Templates\TemplatePostType;
use Ragnamox\Templates\TemplateResolver;

final class PopupRenderer
{
    public function __construct(
        private readonly PageRenderer $pageRenderer,
        private readonly TemplateResolver $templateResolver,
    ) {
    }

    public function register(): void
    {
        add_action('wp_footer', [$this, 'renderActivePopups'], 30);
    }

    public function renderActivePopups(): void
    {
        $rgmxParam = isset($_GET['ragnamox']) && is_string($_GET['ragnamox']) ? sanitize_key((string) wp_unslash($_GET['ragnamox'])) : '';
        if (is_admin() || $rgmxParam === 'run') {
            return;
        }

        $popupIds = $this->templateResolver->resolveActiveTemplateIds('popup');
        if ($popupIds === []) {
            return;
        }

        echo '<style>.rgmx-popup-backdrop{position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.62);display:none;align-items:center;justify-content:center;padding:20px}.rgmx-popup-backdrop.is-open{display:flex}.rgmx-popup-dialog{position:relative;max-width:680px;width:100%;max-height:90vh;overflow:auto;background:#111419;color:#f1f5f9;border-radius:12px;box-shadow:0 24px 64px rgba(0,0,0,.55)}.rgmx-popup-close{position:absolute;top:10px;right:10px;z-index:2;width:30px;height:30px;border-radius:999px;border:none;background:rgba(0,0,0,.55);color:#fff;font-size:18px;cursor:pointer;line-height:1}</style>';

        foreach ($popupIds as $popupId) {
            $rawConditions = get_post_meta($popupId, TemplatePostType::META_CONDITIONS, true);
            $triggerCfg = TemplateConditionEvaluator::decodeConditions($rawConditions);
            $trigger = isset($triggerCfg['popup_trigger']) && is_string($triggerCfg['popup_trigger'])
                ? $triggerCfg['popup_trigger']
                : 'click';
            $triggerVal = isset($triggerCfg['popup_value']) && is_scalar($triggerCfg['popup_value'])
                ? (string) $triggerCfg['popup_value']
                : '';

            $html = $this->pageRenderer->renderPost($popupId);
            if ($html === '') {
                continue;
            }

            printf(
                '<div id="rgmx-popup-%d" class="rgmx-popup-backdrop" data-rgmx-popup="true" data-rgmx-popup-trigger="%s" data-rgmx-popup-value="%s" aria-hidden="true"><div class="rgmx-popup-dialog" role="dialog" aria-modal="true"><button type="button" class="rgmx-popup-close" data-rgmx-popup-close="true" aria-label="Close popup">&times;</button>%s</div></div>',
                $popupId,
                esc_attr($trigger),
                esc_attr($triggerVal),
                $html
            );
        }
    }
}
