<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class ShortcodeElement extends AbstractElement
{
    public function name(): string { return 'shortcode'; }
    public function label(): string { return 'Shortcode'; }
    public function category(): string { return 'code'; }

    public function controls(): array
    {
        return ['shortcode' => ['type' => 'text', 'default' => '']];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        if (!empty($node->settings['_shortcodeRestricted'])) {
            return '';
        }
        $raw = isset($node->settings['shortcode']) && is_string($node->settings['shortcode']) ? $node->settings['shortcode'] : '';
        if ($raw === '') {
            return '';
        }
        $rendered = do_shortcode($raw);
        return sprintf('<div%s>%s</div>', $this->renderRootAttrs($node, ['rgmx-shortcode']), $rendered);
    }
}
