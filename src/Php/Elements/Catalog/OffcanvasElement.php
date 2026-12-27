<?php
declare(strict_types=1);

namespace Ragnamok\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Domain\ElementNode;
use Ragnamok\Elements\AbstractElement;

final class OffcanvasElement extends AbstractElement
{
    public function name(): string { return 'offcanvas'; }
    public function label(): string { return 'Offcanvas'; }
    public function category(): string { return 'interactive'; }
    public function isNestable(): bool { return true; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        return sprintf('<aside%s data-rgm-offcanvas="true" aria-hidden="true">%s</aside>', $this->renderRootAttrs($node, ['rgm-offcanvas']), $childrenHtml);
    }
}
