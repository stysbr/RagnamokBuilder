<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class NavNestedElement extends AbstractElement
{
    public function name(): string { return 'nav-nested'; }
    public function label(): string { return 'Nav Nested'; }
    public function category(): string { return 'navigation'; }
    public function isNestable(): bool { return true; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        return sprintf('<nav%s aria-label="Primary">%s</nav>', $this->renderRootAttrs($node, ['rgmx-nav']), $childrenHtml);
    }
}
