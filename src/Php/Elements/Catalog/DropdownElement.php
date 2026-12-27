<?php
declare(strict_types=1);

namespace Ragnamok\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Domain\ElementNode;
use Ragnamok\Elements\AbstractElement;

final class DropdownElement extends AbstractElement
{
    public function name(): string { return 'dropdown'; }
    public function label(): string { return 'Dropdown'; }
    public function category(): string { return 'interactive'; }
    public function isNestable(): bool { return true; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        return sprintf('<div%s data-rgm-dropdown="true">%s</div>', $this->renderRootAttrs($node, ['rgm-dropdown']), $childrenHtml);
    }
}
