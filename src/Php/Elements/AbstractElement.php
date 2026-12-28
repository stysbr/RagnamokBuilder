<?php
declare(strict_types=1);

namespace Ragnamox\Elements;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Rendering\HtmlAttributeBuilder;

abstract class AbstractElement
{
    /** @var list<string> */
    protected const ALLOWED_TAGS = [
        'section', 'div', 'article', 'aside', 'header', 'footer', 'main', 'nav', 'ul', 'ol', 'li',
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'a', 'button', 'figure', 'figcaption',
    ];

    abstract public function name(): string;

    abstract public function label(): string;

    abstract public function category(): string;

    public function isNestable(): bool
    {
        return false;
    }

    /**
     * @return array<string, mixed>
     */
    public function controls(): array
    {
        return [];
    }

    /**
     * @return array<string, mixed>
     */
    public function schema(): array
    {
        return [
            'name' => $this->name(),
            'label' => $this->label(),
            'category' => $this->category(),
            'nestable' => $this->isNestable(),
            'controls' => $this->controls(),
        ];
    }

    abstract public function render(ElementNode $node, string $childrenHtml = ''): string;

    protected function resolveTag(ElementNode $node, string $default): string
    {
        $raw = $node->settings['tag'] ?? $default;
        if (is_string($raw)) {
            $tag = strtolower(trim($raw));
            if (in_array($tag, self::ALLOWED_TAGS, true)) {
                return $tag;
            }
        }

        return $default;
    }

    /**
     * @param list<string> $baseClasses
     * @return array<string, mixed>
     */
    protected function rootAttributes(ElementNode $node, array $baseClasses = []): array
    {
        $classes = $baseClasses;
        $classes[] = 'rgmx-el-' . $this->name();

        if (isset($node->settings['_cssClasses']) && is_string($node->settings['_cssClasses'])) {
            foreach (preg_split('/\s+/', trim($node->settings['_cssClasses'])) ?: [] as $cls) {
                if ($cls !== '') {
                    $classes[] = sanitize_html_class($cls);
                }
            }
        }

        $htmlId = isset($node->settings['_cssId']) && is_string($node->settings['_cssId']) && $node->settings['_cssId'] !== ''
            ? $node->settings['_cssId']
            : (isset($node->settings['_renderHtmlId']) && is_string($node->settings['_renderHtmlId']) && $node->settings['_renderHtmlId'] !== ''
                ? $node->settings['_renderHtmlId']
                : $node->id);

        $attrs = [
            'id' => $htmlId,
            'data-rgmx-id' => $node->id,
            'class' => implode(' ', array_unique(array_filter($classes))),
        ];

        return array_merge($attrs, HtmlAttributeBuilder::extractCustomAttributes($node->settings));
    }

    /**
     * @param list<string> $baseClasses
     */
    protected function renderRootAttrs(ElementNode $node, array $baseClasses = []): string
    {
        return HtmlAttributeBuilder::build($this->rootAttributes($node, $baseClasses));
    }
}
