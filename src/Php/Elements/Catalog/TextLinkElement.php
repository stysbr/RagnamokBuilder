<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class TextLinkElement extends AbstractElement
{
    public function name(): string { return 'text-link'; }
    public function label(): string { return 'Text Link'; }
    public function category(): string { return 'basic'; }

    public function controls(): array
    {
        return [
            'text' => ['type' => 'text', 'label' => 'Link Text', 'default' => 'Learn more →'],
            'href' => ['type' => 'text', 'label' => 'URL', 'default' => '#'],
            'target' => ['type' => 'select', 'label' => 'Target', 'options' => ['_self', '_blank'], 'default' => '_self'],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $text = isset($node->settings['text']) && is_string($node->settings['text']) ? $node->settings['text'] : 'Learn more';
        $href = isset($node->settings['href']) && is_string($node->settings['href']) ? $node->settings['href'] : '#';
        $target = ($node->settings['target'] ?? '') === '_blank' ? ' target="_blank" rel="noopener noreferrer"' : '';
        return sprintf(
            '<a%s href="%s"%s>%s</a>',
            $this->renderRootAttrs($node, ['rgmx-text-link']),
            esc_url($href),
            $target,
            wp_kses_post($text)
        );
    }
}
