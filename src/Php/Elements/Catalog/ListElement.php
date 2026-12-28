<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class ListElement extends AbstractElement
{
    public function name(): string { return 'list'; }
    public function label(): string { return 'List'; }
    public function category(): string { return 'basic'; }

    public function controls(): array
    {
        return [
            'items' => ['type' => 'textarea', 'label' => 'Items (one per line)', 'default' => "Fast performance\nClean semantic HTML\nAgent-first workflow"],
            'list_type' => ['type' => 'select', 'label' => 'List Type', 'options' => ['ul', 'ol'], 'default' => 'ul'],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $raw = isset($node->settings['items']) && is_string($node->settings['items']) ? $node->settings['items'] : '';
        $tag = ($node->settings['list_type'] ?? 'ul') === 'ol' ? 'ol' : 'ul';

        $liHtml = '';
        foreach (preg_split('/\r\n|\r|\n/', $raw) ?: [] as $line) {
            $trimmed = trim($line);
            if ($trimmed === '') {
                continue;
            }
            $liHtml .= '<li>' . wp_kses_post($trimmed) . '</li>';
        }

        return sprintf(
            '<%s%s>%s</%s>',
            $tag,
            $this->renderRootAttrs($node, ['rgmx-list']),
            $liHtml,
            $tag
        );
    }
}
