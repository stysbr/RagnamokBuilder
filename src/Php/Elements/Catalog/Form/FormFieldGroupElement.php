<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog\Form;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class FormFieldGroupElement extends AbstractElement
{
    public function name(): string { return 'form-field-group'; }
    public function label(): string { return 'Field Row'; }
    public function category(): string { return 'form'; }
    public function isNestable(): bool { return true; }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        return sprintf('<div%s>%s</div>', $this->renderRootAttrs($node, ['rgmx-form-group']), $childrenHtml);
    }
}
