<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class PostTitleElement extends AbstractElement
{
    public function name(): string { return 'post-title'; }
    public function label(): string { return 'Post Title'; }
    public function category(): string { return 'wordpress'; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $tag = $this->resolveTag($node, 'h1');
        return sprintf('<%1$s%2$s>%3$s</%1$s>', $tag, $this->renderRootAttrs($node, ['rgmx-post-title']), esc_html(get_the_title()));
    }
}
