<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class SectionElement extends AbstractElement
{
    public function name(): string { return 'section'; }
    public function label(): string { return 'Section'; }
    public function category(): string { return 'layout'; }
    public function isNestable(): bool { return true; }

    public function controls(): array
    {
        return [
            'tag' => ['type' => 'select', 'default' => 'section', 'options' => ['section', 'header', 'footer', 'main', 'article', 'aside', 'div']],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $tag = $this->resolveTag($node, 'section');
        $attrs = $this->renderRootAttrs($node, ['rgmx-section']);

        return sprintf('<%1$s%2$s>%3$s</%1$s>', $tag, $attrs, $childrenHtml);
    }
}
