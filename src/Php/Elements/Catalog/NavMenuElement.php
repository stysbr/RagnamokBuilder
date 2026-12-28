<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class NavMenuElement extends AbstractElement
{
    public function name(): string { return 'nav-menu'; }
    public function label(): string { return 'Nav Menu'; }
    public function category(): string { return 'navigation'; }

    public function controls(): array
    {
        return [
            'menu' => ['type' => 'text', 'label' => 'Menu Name / Slug / ID', 'default' => ''],
            'direction' => ['type' => 'select', 'label' => 'Direction', 'options' => ['row', 'column'], 'default' => 'row'],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $menu = isset($node->settings['menu']) && is_string($node->settings['menu']) ? trim($node->settings['menu']) : '';
        $dir = ($node->settings['direction'] ?? 'row') === 'column' ? 'column' : 'row';

        $menuHtml = '';
        if (function_exists('wp_nav_menu')) {
            $args = [
                'echo' => false,
                'container' => false,
                'menu_class' => 'rgmx-nav-menu__list rgmx-nav-menu--' . $dir,
                'fallback_cb' => false,
            ];
            if ($menu !== '') {
                $args['menu'] = $menu;
            } else {
                $args['theme_location'] = 'primary';
            }
            $rendered = wp_nav_menu($args);
            $menuHtml = is_string($rendered) ? $rendered : '';
        }

        return sprintf('<nav%s aria-label="Menu">%s</nav>', $this->renderRootAttrs($node, ['rgmx-nav-menu']), $menuHtml);
    }
}
