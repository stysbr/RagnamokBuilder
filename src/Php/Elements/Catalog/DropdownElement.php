<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class DropdownElement extends AbstractElement
{
    public function name(): string { return 'dropdown'; }
    public function label(): string { return 'Dropdown'; }
    public function category(): string { return 'interactive'; }
    public function isNestable(): bool { return true; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        return sprintf('<div%s data-rgmx-dropdown="true">%s</div>', $this->renderRootAttrs($node, ['rgmx-dropdown']), $childrenHtml);
    }
}
