<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class IconBoxElement extends AbstractElement
{
    public function name(): string { return 'icon-box'; }
    public function label(): string { return 'Icon Box'; }
    public function category(): string { return 'basic'; }

    public function controls(): array
    {
        return [
            'icon' => ['type' => 'text', 'label' => 'Icon / Symbol', 'default' => '★'],
            'title' => ['type' => 'text', 'label' => 'Heading', 'default' => 'Feature Title'],
            'text' => ['type' => 'textarea', 'label' => 'Description', 'default' => 'Short crisp explanation of this feature.'],
            'href' => ['type' => 'text', 'label' => 'Optional URL', 'default' => ''],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $icon = isset($node->settings['icon']) && is_string($node->settings['icon']) ? $node->settings['icon'] : '★';
        $title = isset($node->settings['title']) && is_string($node->settings['title']) ? $node->settings['title'] : 'Feature Title';
        $text = isset($node->settings['text']) && is_string($node->settings['text']) ? $node->settings['text'] : '';
        $href = isset($node->settings['href']) && is_string($node->settings['href']) ? trim($node->settings['href']) : '';

        $inner = sprintf(
            '<span class="rgmx-icon-box__icon" aria-hidden="true">%s</span><div class="rgmx-icon-box__body"><h3 class="rgmx-icon-box__title">%s</h3>%s</div>',
            esc_html($icon),
            wp_kses_post($title),
            $text !== '' ? '<p class="rgmx-icon-box__text">' . wp_kses_post($text) . '</p>' : ''
        );

        if ($href !== '') {
            return sprintf('<a%s href="%s">%s</a>', $this->renderRootAttrs($node, ['rgmx-icon-box']), esc_url($href), $inner);
        }
        return sprintf('<div%s>%s</div>', $this->renderRootAttrs($node, ['rgmx-icon-box']), $inner);
    }
}
