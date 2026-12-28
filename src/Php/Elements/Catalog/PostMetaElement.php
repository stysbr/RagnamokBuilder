<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class PostMetaElement extends AbstractElement
{
    public function name(): string { return 'post-meta'; }
    public function label(): string { return 'Post Meta'; }
    public function category(): string { return 'wordpress'; }

    public function controls(): array
    {
        return [
            'show_author' => ['type' => 'toggle', 'label' => 'Show Author', 'default' => true],
            'show_date' => ['type' => 'toggle', 'label' => 'Show Date', 'default' => true],
            'show_categories' => ['type' => 'toggle', 'label' => 'Show Categories', 'default' => false],
            'separator' => ['type' => 'text', 'label' => 'Separator', 'default' => '·'],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $parts = [];
        $showAuthor = !array_key_exists('show_author', $node->settings) || !empty($node->settings['show_author']);
        $showDate = !array_key_exists('show_date', $node->settings) || !empty($node->settings['show_date']);
        $showCats = !empty($node->settings['show_categories']);
        $sep = isset($node->settings['separator']) && is_string($node->settings['separator']) ? trim($node->settings['separator']) : '·';

        if ($showAuthor && function_exists('get_the_author')) {
            $author = get_the_author();
            if ($author !== '') {
                $parts[] = '<span class="rgmx-meta-author">' . esc_html($author) . '</span>';
            }
        }
        if ($showDate && function_exists('get_the_date')) {
            $date = get_the_date();
            if (is_string($date) && $date !== '') {
                $parts[] = sprintf('<time class="rgmx-meta-date" datetime="%s">%s</time>', esc_attr((string) get_the_date('c')), esc_html($date));
            }
        }
        if ($showCats && function_exists('get_the_category_list')) {
            $cats = get_the_category_list(', ');
            if (is_string($cats) && $cats !== '') {
                $parts[] = '<span class="rgmx-meta-cats">' . wp_kses_post($cats) . '</span>';
            }
        }

        if ($parts === []) {
            return '';
        }

        $sepHtml = sprintf(' <span class="rgmx-meta-sep" aria-hidden="true">%s</span> ', esc_html($sep));
        return sprintf(
            '<div%s>%s</div>',
            $this->renderRootAttrs($node, ['rgmx-post-meta']),
            implode($sepHtml, $parts)
        );
    }
}
