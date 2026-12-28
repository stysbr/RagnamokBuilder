<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class PaginationElement extends AbstractElement
{
    public function name(): string { return 'pagination'; }
    public function label(): string { return 'Pagination'; }
    public function category(): string { return 'wordpress'; }

    public function controls(): array
    {
        return [
            'prev_text' => ['type' => 'text', 'label' => 'Prev Label', 'default' => '← Prev'],
            'next_text' => ['type' => 'text', 'label' => 'Next Label', 'default' => 'Next →'],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $prev = isset($node->settings['prev_text']) && is_string($node->settings['prev_text']) ? $node->settings['prev_text'] : '← Prev';
        $next = isset($node->settings['next_text']) && is_string($node->settings['next_text']) ? $node->settings['next_text'] : 'Next →';

        if (!function_exists('paginate_links')) {
            return '';
        }

        $links = paginate_links([
            'prev_text' => esc_html($prev),
            'next_text' => esc_html($next),
            'type' => 'list',
        ]);

        if (!is_string($links) || $links === '') {
            return '';
        }

        return sprintf(
            '<nav%s aria-label="Pagination">%s</nav>',
            $this->renderRootAttrs($node, ['rgmx-pagination']),
            $links
        );
    }
}
