<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class ContainerElement extends AbstractElement
{
    public function name(): string { return 'container'; }
    public function label(): string { return 'Container'; }
    public function category(): string { return 'layout'; }
    public function isNestable(): bool { return true; }

    public function controls(): array
    {
        return [
            'tag' => ['type' => 'select', 'default' => 'div', 'options' => ['div', 'section', 'article', 'aside', 'nav', 'ul', 'ol']],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $tag = $this->resolveTag($node, 'div');
        $attrs = $this->renderRootAttrs($node, ['rgmx-container']);

        return sprintf('<%1$s%2$s>%3$s</%1$s>', $tag, $attrs, $childrenHtml);
    }
}
