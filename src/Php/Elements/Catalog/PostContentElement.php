<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class PostContentElement extends AbstractElement
{
    public function name(): string { return 'post-content'; }
    public function label(): string { return 'Post Content'; }
    public function category(): string { return 'wordpress'; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $content = (string) apply_filters('the_content', get_the_content());
        return sprintf('<div%s>%s</div>', $this->renderRootAttrs($node, ['rgmx-post-content']), $content);
    }
}
