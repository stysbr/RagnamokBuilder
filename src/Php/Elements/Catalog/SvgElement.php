<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;
use Ragnamox\Styling\SvgSanitizer;

final class SvgElement extends AbstractElement
{
    public function name(): string { return 'svg'; }
    public function label(): string { return 'SVG / Icon'; }
    public function category(): string { return 'basic'; }

    public function controls(): array
    {
        return ['svg' => ['type' => 'code', 'language' => 'html', 'default' => '']];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $raw = isset($node->settings['svg']) && is_string($node->settings['svg']) ? $node->settings['svg'] : '';
        if ($raw === '') {
            return '';
        }
        $clean = (new SvgSanitizer())->sanitize($raw);
        return sprintf('<span%s>%s</span>', $this->renderRootAttrs($node, ['rgmx-svg']), $clean);
    }
}
