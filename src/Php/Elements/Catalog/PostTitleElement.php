<?php
declare(strict_types=1);

namespace Ragnamok\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Domain\ElementNode;
use Ragnamok\Elements\AbstractElement;

final class PostTitleElement extends AbstractElement
{
    public function name(): string { return 'post-title'; }
    public function label(): string { return 'Post Title'; }
    public function category(): string { return 'wordpress'; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $tag = $this->resolveTag($node, 'h1');
        return sprintf('<%1$s%2$s>%3$s</%1$s>', $tag, $this->renderRootAttrs($node, ['rgm-post-title']), esc_html(get_the_title()));
    }
}
