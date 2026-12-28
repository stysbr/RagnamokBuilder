<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class AccordionNestedElement extends AbstractElement
{
    public function name(): string { return 'accordion-nested'; }
    public function label(): string { return 'Accordion Nested'; }
    public function category(): string { return 'interactive'; }
    public function isNestable(): bool { return true; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        return sprintf('<div%s data-rgmx-accordion="true">%s</div>', $this->renderRootAttrs($node, ['rgmx-accordion']), $childrenHtml);
    }
}
