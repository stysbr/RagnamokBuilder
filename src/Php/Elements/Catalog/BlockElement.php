<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class BlockElement extends AbstractElement
{
    public function name(): string { return 'block'; }
    public function label(): string { return 'Block'; }
    public function category(): string { return 'layout'; }
    public function isNestable(): bool { return true; }

    public function controls(): array
    {
        return [
            'tag' => ['type' => 'select', 'default' => 'div', 'options' => ['div', 'article', 'aside', 'figure', 'li', 'nav']],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $tag = $this->resolveTag($node, 'div');
        $attrs = $this->renderRootAttrs($node, ['rgmx-block']);

        return sprintf('<%1$s%2$s>%3$s</%1$s>', $tag, $attrs, $childrenHtml);
    }
}
