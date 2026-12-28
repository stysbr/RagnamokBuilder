<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class SiteLogoElement extends AbstractElement
{
    public function name(): string { return 'site-logo'; }
    public function label(): string { return 'Site Logo'; }
    public function category(): string { return 'navigation'; }

    public function controls(): array
    {
        return [
            'src' => ['type' => 'image', 'label' => 'Logo Image (optional)', 'default' => ''],
            'text' => ['type' => 'text', 'label' => 'Fallback Text', 'default' => ''],
            'max_width' => ['type' => 'text', 'label' => 'Max Width', 'default' => '160px'],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $src = isset($node->settings['src']) && is_string($node->settings['src']) ? trim($node->settings['src']) : '';
        if ($src === '' && function_exists('get_theme_mod')) {
            $customLogoId = (int) get_theme_mod('custom_logo');
            if ($customLogoId > 0) {
                $url = wp_get_attachment_image_url($customLogoId, 'full');
                if (is_string($url)) {
                    $src = $url;
                }
            }
        }
        $siteName = isset($node->settings['text']) && is_string($node->settings['text']) && trim($node->settings['text']) !== ''
            ? $node->settings['text']
            : get_bloginfo('name');
        $maxW = isset($node->settings['max_width']) && is_string($node->settings['max_width']) && trim($node->settings['max_width']) !== ''
            ? trim($node->settings['max_width'])
            : '160px';

        $inner = $src !== ''
            ? sprintf('<img src="%s" alt="%s" style="max-width:%s;height:auto;display:block;">', esc_url($src), esc_attr($siteName), esc_attr($maxW))
            : '<span class="rgmx-site-logo__text">' . esc_html($siteName) . '</span>';

        return sprintf('<a%s href="%s" rel="home">%s</a>', $this->renderRootAttrs($node, ['rgmx-site-logo']), esc_url(home_url('/')), $inner);
    }
}
