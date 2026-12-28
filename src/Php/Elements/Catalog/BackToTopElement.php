<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class BackToTopElement extends AbstractElement
{
    public function name(): string { return 'back-to-top'; }
    public function label(): string { return 'Back to Top'; }
    public function category(): string { return 'interactive'; }

    public function controls(): array
    {
        return [
            'text' => ['type' => 'text', 'label' => 'Label', 'default' => '↑ Top'],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $text = isset($node->settings['text']) && is_string($node->settings['text']) && trim($node->settings['text']) !== ''
            ? $node->settings['text']
            : '↑ Top';
        return sprintf(
            '<button%s type="button" data-rgmx-back-to-top="true" aria-label="Back to top">%s</button>',
            $this->renderRootAttrs($node, ['rgmx-back-to-top']),
            esc_html($text)
        );
    }
}
