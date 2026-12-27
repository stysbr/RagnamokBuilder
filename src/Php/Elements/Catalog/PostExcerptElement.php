<?php
declare(strict_types=1);

namespace Ragnamok\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Domain\ElementNode;
use Ragnamok\Elements\AbstractElement;

final class PostExcerptElement extends AbstractElement
{
    public function name(): string { return 'post-excerpt'; }
    public function label(): string { return 'Post Excerpt'; }
    public function category(): string { return 'wordpress'; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        return sprintf('<div%s>%s</div>', $this->renderRootAttrs($node, ['rgm-post-excerpt']), wp_kses_post(get_the_excerpt()));
    }
}
