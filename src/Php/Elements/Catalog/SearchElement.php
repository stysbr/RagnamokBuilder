<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class SearchElement extends AbstractElement
{
    public function name(): string { return 'search'; }
    public function label(): string { return 'Search Form'; }
    public function category(): string { return 'wordpress'; }

    public function controls(): array
    {
        return [
            'placeholder' => ['type' => 'text', 'label' => 'Placeholder', 'default' => 'Search...'],
            'button_text' => ['type' => 'text', 'label' => 'Button Label', 'default' => 'Search'],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $placeholder = isset($node->settings['placeholder']) && is_string($node->settings['placeholder']) ? $node->settings['placeholder'] : 'Search...';
        $btnText = isset($node->settings['button_text']) && is_string($node->settings['button_text']) ? $node->settings['button_text'] : 'Search';
        $value = function_exists('get_search_query') ? get_search_query() : '';

        return sprintf(
            '<form%s role="search" method="get" action="%s"><input type="search" class="rgmx-search__input" name="s" value="%s" placeholder="%s" aria-label="Search"><button type="submit" class="rgmx-search__btn">%s</button></form>',
            $this->renderRootAttrs($node, ['rgmx-search']),
            esc_url(home_url('/')),
            esc_attr($value),
            esc_attr($placeholder),
            esc_html($btnText)
        );
    }
}
