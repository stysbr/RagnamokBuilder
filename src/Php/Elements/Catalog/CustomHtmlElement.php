<?php
declare(strict_types=1);

namespace Ragnamok\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Domain\ElementNode;
use Ragnamok\Elements\AbstractElement;

final class CustomHtmlElement extends AbstractElement
{
    public function name(): string { return 'custom-html'; }
    public function label(): string { return 'Custom HTML'; }
    public function category(): string { return 'code'; }

    public function controls(): array
    {
        return [
            'html' => ['type' => 'code', 'language' => 'html', 'default' => ''],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $html = isset($node->settings['html']) && is_string($node->settings['html']) ? $node->settings['html'] : '';
        $attrs = $this->renderRootAttrs($node, ['rgm-custom-html']);

        return sprintf('<div%s>%s</div>', $attrs, $html);
    }
}
