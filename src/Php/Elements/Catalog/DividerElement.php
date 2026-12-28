<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class DividerElement extends AbstractElement
{
    public function name(): string { return 'divider'; }
    public function label(): string { return 'Divider'; }
    public function category(): string { return 'basic'; }

    public function controls(): array
    {
        return [
            'label' => ['type' => 'text', 'label' => 'Center Label (optional)', 'default' => ''],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $label = isset($node->settings['label']) && is_string($node->settings['label']) ? trim($node->settings['label']) : '';
        if ($label !== '') {
            return sprintf(
                '<div%s><span class="rgmx-divider-line"></span><span class="rgmx-divider-label">%s</span><span class="rgmx-divider-line"></span></div>',
                $this->renderRootAttrs($node, ['rgmx-divider', 'rgmx-divider--text']),
                esc_html($label)
            );
        }
        return sprintf('<hr%s>', $this->renderRootAttrs($node, ['rgmx-divider']));
    }
}
