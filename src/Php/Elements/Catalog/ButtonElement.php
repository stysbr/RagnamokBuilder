<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;
use Ragnamox\Rendering\HtmlAttributeBuilder;

final class ButtonElement extends AbstractElement
{
    public function name(): string { return 'button'; }
    public function label(): string { return 'Button'; }
    public function category(): string { return 'basic'; }

    public function controls(): array
    {
        return [
            'text' => ['type' => 'text', 'default' => 'Button'],
            'href' => ['type' => 'text', 'default' => ''],
            'target' => ['type' => 'select', 'default' => '', 'options' => ['', '_blank']],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $rawText = isset($node->settings['text']) && is_string($node->settings['text']) ? $node->settings['text'] : '';
        $text = html_entity_decode($rawText, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $rawHref = isset($node->settings['href']) && is_string($node->settings['href']) ? trim($node->settings['href']) : '';
        $href = $rawHref !== '' ? html_entity_decode($rawHref, ENT_QUOTES | ENT_HTML5, 'UTF-8') : '';
        $attrs = $this->rootAttributes($node, ['rgmx-button']);

        if ($href !== '') {
            $attrs['href'] = esc_url($href);
            if (($node->settings['target'] ?? '') === '_blank') {
                $attrs['target'] = '_blank';
                $attrs['rel'] = 'noopener noreferrer';
            }
            return '<a' . HtmlAttributeBuilder::build($attrs) . '>' . esc_html($text) . '</a>';
        }

        $attrs['type'] = 'button';
        return '<button' . HtmlAttributeBuilder::build($attrs) . '>' . esc_html($text) . '</button>';
    }
}
