<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class OffcanvasElement extends AbstractElement
{
    public function name(): string { return 'offcanvas'; }
    public function label(): string { return 'Offcanvas'; }
    public function category(): string { return 'interactive'; }
    public function isNestable(): bool { return true; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        return sprintf('<aside%s data-rgmx-offcanvas="true" aria-hidden="true">%s</aside>', $this->renderRootAttrs($node, ['rgmx-offcanvas']), $childrenHtml);
    }
}
