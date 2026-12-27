<?php
declare(strict_types=1);

namespace Ragnamok\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Domain\ElementNode;
use Ragnamok\Elements\AbstractElement;

final class SlotElement extends AbstractElement
{
    public function name(): string { return 'slot'; }
    public function label(): string { return 'Slot'; }
    public function category(): string { return 'layout'; }
    public function isNestable(): bool { return true; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $slotHtml = ComponentElement::isRendering()
            && isset($node->settings['_slotHtml'])
            && is_string($node->settings['_slotHtml'])
            ? $node->settings['_slotHtml']
            : $childrenHtml;

        return sprintf('<div%s>%s</div>', $this->renderRootAttrs($node, ['rgm-slot']), $slotHtml);
    }
}
