<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class TextElement extends AbstractElement
{
    public function name(): string { return 'text'; }
    public function label(): string { return 'Text'; }
    public function category(): string { return 'basic'; }

    public function controls(): array
    {
        return [
            'text' => ['type' => 'textarea', 'default' => ''],
            'tag' => ['type' => 'select', 'default' => 'p', 'options' => ['p', 'span', 'div']],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $tag = $this->resolveTag($node, 'p');
        $text = isset($node->settings['text']) && is_string($node->settings['text']) ? $node->settings['text'] : '';
        $attrs = $this->renderRootAttrs($node, ['rgmx-text']);

        return sprintf('<%1$s%2$s>%3$s</%1$s>', $tag, $attrs, wp_kses_post($text));
    }
}
