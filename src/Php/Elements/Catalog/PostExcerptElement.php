<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class PostExcerptElement extends AbstractElement
{
    public function name(): string { return 'post-excerpt'; }
    public function label(): string { return 'Post Excerpt'; }
    public function category(): string { return 'wordpress'; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        return sprintf('<div%s>%s</div>', $this->renderRootAttrs($node, ['rgmx-post-excerpt']), wp_kses_post(get_the_excerpt()));
    }
}
