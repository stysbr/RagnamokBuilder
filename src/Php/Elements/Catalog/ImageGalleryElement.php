<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class ImageGalleryElement extends AbstractElement
{
    public function name(): string { return 'image-gallery'; }
    public function label(): string { return 'Image Gallery'; }
    public function category(): string { return 'basic'; }

    public function controls(): array
    {
        return [
            'images' => ['type' => 'textarea', 'label' => 'Image URLs (one per line, url|alt)', 'default' => ''],
            'columns' => ['type' => 'number', 'label' => 'Columns', 'default' => 3],
            'gap' => ['type' => 'text', 'label' => 'Gap', 'default' => '12px'],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $raw = isset($node->settings['images']) && is_string($node->settings['images']) ? $node->settings['images'] : '';
        $cols = isset($node->settings['columns']) && is_numeric($node->settings['columns']) ? max(1, min(8, (int) $node->settings['columns'])) : 3;
        $gap = isset($node->settings['gap']) && is_string($node->settings['gap']) && trim($node->settings['gap']) !== '' ? trim($node->settings['gap']) : '12px';

        $itemsHtml = '';
        foreach (preg_split('/\r\n|\r|\n/', $raw) ?: [] as $line) {
            $trimmed = trim($line);
            if ($trimmed === '') {
                continue;
            }
            $parts = explode('|', $trimmed, 2);
            $url = esc_url(trim($parts[0]));
            if ($url === '') {
                continue;
            }
            $alt = isset($parts[1]) ? esc_attr(trim($parts[1])) : '';
            $itemsHtml .= sprintf('<figure class="rgmx-gallery-item"><img src="%s" alt="%s" loading="lazy"></figure>', $url, $alt);
        }

        return sprintf(
            '<div%s style="display:grid;grid-template-columns:repeat(%d,minmax(0,1fr));gap:%s;">%s</div>',
            $this->renderRootAttrs($node, ['rgmx-gallery']),
            $cols,
            esc_attr($gap),
            $itemsHtml
        );
    }
}
