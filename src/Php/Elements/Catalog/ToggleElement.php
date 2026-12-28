<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class ToggleElement extends AbstractElement
{
    public function name(): string { return 'toggle'; }
    public function label(): string { return 'Toggle'; }
    public function category(): string { return 'interactive'; }

    public function controls(): array
    {
        return [
            'text' => ['type' => 'text', 'label' => 'Label', 'default' => 'Toggle'],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $rawText = isset($node->settings['text']) && is_string($node->settings['text']) ? trim($node->settings['text']) : '';
        $inner = $childrenHtml !== '' ? $childrenHtml : esc_html($rawText !== '' ? $rawText : 'Toggle');
        return sprintf('<button%s type="button" data-rgmx-toggle="true" aria-expanded="false">%s</button>', $this->renderRootAttrs($node, ['rgmx-toggle']), $inner);
    }
}
