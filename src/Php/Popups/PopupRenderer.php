<?php
declare(strict_types=1);

namespace Ragnamok\Popups;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Rendering\PageRenderer;
use Ragnamok\Templates\TemplateConditionEvaluator;
use Ragnamok\Templates\TemplatePostType;
use Ragnamok\Templates\TemplateResolver;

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
        $rgmParam = isset($_GET['ragnamok']) && is_string($_GET['ragnamok']) ? sanitize_key((string) wp_unslash($_GET['ragnamok'])) : '';
        if (is_admin() || $rgmParam === 'run') {
            return;
        }

        $popupIds = $this->templateResolver->resolveActiveTemplateIds('popup');
        if ($popupIds === []) {
            return;
        }

        echo '<style>.rgm-popup-backdrop{position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.62);display:none;align-items:center;justify-content:center;padding:20px}.rgm-popup-backdrop.is-open{display:flex}.rgm-popup-dialog{position:relative;max-width:680px;width:100%;max-height:90vh;overflow:auto;background:#111419;color:#f1f5f9;border-radius:12px;box-shadow:0 24px 64px rgba(0,0,0,.55)}.rgm-popup-close{position:absolute;top:10px;right:10px;z-index:2;width:30px;height:30px;border-radius:999px;border:none;background:rgba(0,0,0,.55);color:#fff;font-size:18px;cursor:pointer;line-height:1}</style>';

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
                '<div id="rgm-popup-%d" class="rgm-popup-backdrop" data-rgm-popup="true" data-rgm-popup-trigger="%s" data-rgm-popup-value="%s" aria-hidden="true"><div class="rgm-popup-dialog" role="dialog" aria-modal="true"><button type="button" class="rgm-popup-close" data-rgm-popup-close="true" aria-label="Close popup">&times;</button>%s</div></div>',
                $popupId,
                esc_attr($trigger),
                esc_attr($triggerVal),
                $html
            );
        }
    }
}
