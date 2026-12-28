<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class VideoElement extends AbstractElement
{
    public function name(): string { return 'video'; }
    public function label(): string { return 'Video'; }
    public function category(): string { return 'basic'; }

    public function controls(): array
    {
        return ['src' => ['type' => 'text', 'default' => '']];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $src = isset($node->settings['src']) && is_string($node->settings['src']) ? esc_url($node->settings['src']) : '';
        if ($src === '') {
            return '';
        }
        return sprintf('<video%s src="%s" controls playsinline preload="metadata"></video>', $this->renderRootAttrs($node, ['rgmx-video']), $src);
    }
}
