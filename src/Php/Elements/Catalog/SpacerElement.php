<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class SpacerElement extends AbstractElement
{
    public function name(): string { return 'spacer'; }
    public function label(): string { return 'Spacer'; }
    public function category(): string { return 'layout'; }

    public function controls(): array
    {
        return [
            'height' => ['type' => 'text', 'label' => 'Height', 'default' => '3rem'],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $height = isset($node->settings['height']) && is_string($node->settings['height']) && trim($node->settings['height']) !== ''
            ? trim($node->settings['height'])
            : '3rem';
        return sprintf(
            '<div%s style="height:%s;" aria-hidden="true"></div>',
            $this->renderRootAttrs($node, ['rgmx-spacer']),
            esc_attr($height)
        );
    }
}
