<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class HeadingElement extends AbstractElement
{
    public function name(): string { return 'heading'; }
    public function label(): string { return 'Heading'; }
    public function category(): string { return 'basic'; }

    public function controls(): array
    {
        return [
            'text' => ['type' => 'text', 'default' => 'Heading'],
            'tag' => ['type' => 'select', 'default' => 'h2', 'options' => ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $tag = $this->resolveTag($node, 'h2');
        $text = isset($node->settings['text']) && is_string($node->settings['text']) ? $node->settings['text'] : '';
        $attrs = $this->renderRootAttrs($node, ['rgmx-heading']);

        return sprintf('<%1$s%2$s>%3$s</%1$s>', $tag, $attrs, wp_kses_post($text));
    }
}
