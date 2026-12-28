<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class BreadcrumbsElement extends AbstractElement
{
    public function name(): string { return 'breadcrumbs'; }
    public function label(): string { return 'Breadcrumbs'; }
    public function category(): string { return 'wordpress'; }

    public function controls(): array
    {
        return [
            'separator' => ['type' => 'text', 'label' => 'Separator', 'default' => '/'],
            'home_label' => ['type' => 'text', 'label' => 'Home Label', 'default' => 'Home'],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $sep = isset($node->settings['separator']) && is_string($node->settings['separator']) ? trim($node->settings['separator']) : '/';
        $home = isset($node->settings['home_label']) && is_string($node->settings['home_label']) && trim($node->settings['home_label']) !== ''
            ? $node->settings['home_label']
            : 'Home';

        $items = [sprintf('<a href="%s">%s</a>', esc_url(home_url('/')), esc_html($home))];
        if (function_exists('is_singular') && is_singular()) {
            $pt = function_exists('get_post_type') ? (string) get_post_type() : 'post';
            if ($pt !== '' && $pt !== 'post' && $pt !== 'page') {
                $ptObj = function_exists('get_post_type_object') ? get_post_type_object($pt) : null;
                $archiveUrl = function_exists('get_post_type_archive_link') ? get_post_type_archive_link($pt) : false;
                if ($ptObj && is_string($archiveUrl) && $archiveUrl !== '') {
                    $items[] = sprintf('<a href="%s">%s</a>', esc_url($archiveUrl), esc_html($ptObj->labels->name ?? $pt));
                }
                if (function_exists('get_object_taxonomies') && function_exists('get_the_terms')) {
                    foreach (get_object_taxonomies($pt, 'objects') as $tax) {
                        if (!is_object($tax) || empty($tax->public) || empty($tax->name)) {
                            continue;
                        }
                        $terms = get_the_terms((int) get_the_ID(), (string) $tax->name);
                        if (is_array($terms) && isset($terms[0])) {
                            $termLink = get_term_link($terms[0]);
                            if (is_string($termLink)) {
                                $items[] = sprintf('<a href="%s">%s</a>', esc_url($termLink), esc_html($terms[0]->name));
                                break;
                            }
                        }
                    }
                }
            } elseif ($pt === 'post') {
                $cats = get_the_category();
                if (is_array($cats) && isset($cats[0])) {
                    $catLink = get_category_link($cats[0]->term_id);
                    if (is_string($catLink)) {
                        $items[] = sprintf('<a href="%s">%s</a>', esc_url($catLink), esc_html($cats[0]->name));
                    }
                }
            }
            $items[] = sprintf('<span aria-current="page">%s</span>', esc_html(get_the_title()));
        } elseif (function_exists('is_archive') && is_archive()) {
            $items[] = sprintf('<span aria-current="page">%s</span>', esc_html(wp_strip_all_tags(get_the_archive_title())));
        } elseif (function_exists('is_search') && is_search()) {
            $items[] = sprintf('<span aria-current="page">%s</span>', esc_html__('Search', 'ragnamox'));
        } elseif (function_exists('is_404') && is_404()) {
            $items[] = '<span aria-current="page">404</span>';
        }

        $sepHtml = sprintf(' <span class="rgmx-bc-sep" aria-hidden="true">%s</span> ', esc_html($sep));
        return sprintf(
            '<nav%s aria-label="Breadcrumb">%s</nav>',
            $this->renderRootAttrs($node, ['rgmx-breadcrumbs']),
            implode($sepHtml, $items)
        );
    }
}
