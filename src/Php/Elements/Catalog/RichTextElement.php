<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class RichTextElement extends AbstractElement
{
    public function name(): string { return 'rich-text'; }
    public function label(): string { return 'Rich Text'; }
    public function category(): string { return 'basic'; }

    public function controls(): array
    {
        return [
            'content' => ['type' => 'textarea', 'label' => 'HTML Content', 'default' => '<p>Write formatted <strong>rich text</strong> content here.</p>'],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $content = isset($node->settings['content']) && is_string($node->settings['content'])
            ? $node->settings['content']
            : (isset($node->settings['text']) && is_string($node->settings['text']) ? $node->settings['text'] : '');
        return sprintf(
            '<div%s>%s</div>',
            $this->renderRootAttrs($node, ['rgmx-rich-text']),
            wp_kses_post($content)
        );
    }
}
