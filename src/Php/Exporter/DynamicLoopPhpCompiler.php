<?php
declare(strict_types=1);

namespace Ragnamox\Exporter;

if (!defined('ABSPATH')) {
    exit;
}

use Ragnamox\Domain\ElementNode;
use Ragnamox\Rendering\HtmlAttributeBuilder;

/**
 * Compiles dedicated WordPress post elements and `_hasLoop` WP_Query blocks
 * into loop-safe, nested-safe PHP template markup.
 */
final class DynamicLoopPhpCompiler
{
    /** @var list<string> */
    private const ALLOWED_HEADING_TAGS = [
        'section', 'div', 'article', 'aside', 'header', 'footer', 'main', 'nav', 'ul', 'ol', 'li',
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'a', 'button', 'figure', 'figcaption',
    ];

    /**
     * @param callable(string, bool=): string $registerToken
     */
    public function compilePostElement(ElementNode $node, callable $registerToken): ?string
    {
        return match ($node->name) {
            'post-title' => sprintf(
                '<%1$s%2$s>%3$s</%1$s>',
                $this->resolveSafeTag($node, 'h1'),
                $this->renderRootAttrs($node, ['rgmx-post-title']),
                $registerToken('<?php echo esc_html(get_the_title()); ?>')
            ),
            'post-excerpt' => sprintf(
                '<div%s>%s</div>',
                $this->renderRootAttrs($node, ['rgmx-post-excerpt']),
                $registerToken('<?php echo wp_kses_post(get_the_excerpt()); ?>')
            ),
            'post-content' => sprintf(
                '<div%s>%s</div>',
                $this->renderRootAttrs($node, ['rgmx-post-content']),
                $registerToken('<?php the_content(); ?>')
            ),
            'post-meta' => $this->compilePostMetaElement($node, $registerToken),
            default => null,
        };
    }

    /**
     * @param callable(): string $renderBody
     * @param callable(string, bool=): string $registerToken
     */
    public function compileLoopNode(ElementNode $node, callable $renderBody, callable $registerToken, int $loopIdx): string
    {
        $itemHtml = $renderBody();
        $config = isset($node->settings['_query']) && is_array($node->settings['_query']) ? $node->settings['_query'] : [];
        $emptyText = isset($config['empty_text']) && is_string($config['empty_text']) ? trim($config['empty_text']) : '';

        if ($itemHtml === '' && $emptyText === '') {
            return '';
        }

        $paginate = isset($config['paginate']) && $config['paginate'] !== false && $config['paginate'] !== '' && $config['paginate'] !== 0;
        $hasExplicitPaged = isset($config['paged']) && is_numeric($config['paged']);
        $args = $this->buildQueryArgs($config, $paginate);

        $qVar = '$rgmx_q_' . $loopIdx;
        $prevVar = '$rgmx_prev_post_' . $loopIdx;
        $pagedVar = '$rgmx_paged_' . $loopIdx;
        $argsCode = var_export($args, true);

        [$pagedInit, $pagedAssign] = $this->buildPagedLines($config, $loopIdx, $pagedVar, $paginate, $hasExplicitPaged);
        $openPhp = "<?php\n{$prevVar} = \$GLOBALS['post'] ?? null;\n{$pagedInit}\$rgmx_args_{$loopIdx} = {$argsCode};\n{$pagedAssign}{$qVar} = new WP_Query(\$rgmx_args_{$loopIdx});\nif ({$qVar}->have_posts()) :\n  while ({$qVar}->have_posts()) : {$qVar}->the_post();\n?>\n";
        $paginationPhp = $paginate ? $this->buildPaginationPhp($qVar, $pagedVar, $loopIdx) : '';
        $cleanup = "\n<?php\n  endwhile;\n  \$GLOBALS['post'] = {$prevVar};\n  if ({$prevVar} instanceof \\WP_Post) { setup_postdata({$prevVar}); } else { wp_reset_postdata(); }\n{$paginationPhp}";

        if ($emptyText !== '') {
            return $registerToken($openPhp)
                . $itemHtml
                . $registerToken($cleanup . "else :\n?>\n")
                . '<p class="rgmx-query-empty">' . esc_html($emptyText) . '</p>'
                . $registerToken("\n<?php\nendif;\n?>");
        }

        return $registerToken($openPhp) . $itemHtml . $registerToken($cleanup . "endif;\n?>");
    }

    /**
     * @param callable(string, bool=): string $registerToken
     */
    private function compilePostMetaElement(ElementNode $node, callable $registerToken): string
    {
        $showAuthor = !array_key_exists('show_author', $node->settings) || (bool) $node->settings['show_author'];
        $showDate = !array_key_exists('show_date', $node->settings) || (bool) $node->settings['show_date'];
        $showCats = isset($node->settings['show_categories']) && (bool) $node->settings['show_categories'];
        if (!$showAuthor && !$showDate && !$showCats) {
            return '';
        }

        $sep = isset($node->settings['separator']) && is_string($node->settings['separator']) ? trim($node->settings['separator']) : '·';
        $sepLiteral = var_export(' <span class="rgmx-meta-sep" aria-hidden="true">' . esc_html($sep) . '</span> ', true);
        $openTagLiteral = var_export('<div' . $this->renderRootAttrs($node, ['rgmx-post-meta']) . '>', true);

        $blocks = [];
        if ($showAuthor) {
            $blocks[] = "  if (function_exists('get_the_author')) {\n    \$author = get_the_author();\n    if (\$author !== '') \$parts[] = '<span class=\"rgmx-meta-author\">' . esc_html(\$author) . '</span>';\n  }\n";
        }
        if ($showDate) {
            $blocks[] = "  if (function_exists('get_the_date')) {\n    \$date = get_the_date();\n    if (is_string(\$date) && \$date !== '') \$parts[] = sprintf('<time class=\"rgmx-meta-date\" datetime=\"%s\">%s</time>', esc_attr((string) get_the_date('c')), esc_html(\$date));\n  }\n";
        }
        if ($showCats) {
            $blocks[] = "  if (function_exists('get_the_category_list')) {\n    \$cats = get_the_category_list(', ');\n    if (is_string(\$cats) && \$cats !== '') \$parts[] = '<span class=\"rgmx-meta-cats\">' . wp_kses_post(\$cats) . '</span>';\n  }\n";
        }

        $php = "<?php\n\$rgmx_meta = (static function (): string {\n  \$parts = [];\n"
            . implode('', $blocks)
            . "  return \$parts === [] ? '' : implode({$sepLiteral}, \$parts);\n})();\nif (\$rgmx_meta !== '') echo {$openTagLiteral} . \$rgmx_meta . '</div>';\n?>";

        return $registerToken($php);
    }

    /**
     * @param array<string, mixed> $config
     * @return array<string, mixed>
     */
    private function buildQueryArgs(array $config, bool $paginate): array
    {
        $args = [
            'post_type' => isset($config['post_type']) && is_string($config['post_type']) ? sanitize_key($config['post_type']) : 'post',
            'post_status' => 'publish',
            'posts_per_page' => isset($config['posts_per_page']) && is_numeric($config['posts_per_page'])
                ? max(1, min(100, (int) $config['posts_per_page']))
                : 10,
            'orderby' => isset($config['orderby']) && is_string($config['orderby']) ? sanitize_key($config['orderby']) : 'date',
            'order' => (isset($config['order']) && is_string($config['order']) && strtoupper($config['order']) === 'ASC') ? 'ASC' : 'DESC',
            'no_found_rows' => !$paginate,
        ];

        if (!$paginate && isset($config['offset']) && is_numeric($config['offset']) && (int) $config['offset'] > 0) {
            $args['offset'] = (int) $config['offset'];
        }
        if (isset($config['taxonomy'], $config['term']) && is_string($config['taxonomy']) && is_string($config['term']) && $config['taxonomy'] !== '' && $config['term'] !== '') {
            $terms = array_values(array_filter(array_map('sanitize_title', explode(',', $config['term'])), static fn(string $t): bool => $t !== ''));
            if ($terms !== []) {
                $args['tax_query'] = [['taxonomy' => sanitize_key($config['taxonomy']), 'field' => 'slug', 'terms' => $terms]];
            }
        }
        if (isset($config['meta_key']) && is_string($config['meta_key']) && $config['meta_key'] !== '') {
            $metaKey = preg_replace('/[^a-zA-Z0-9_\-]/', '', trim($config['meta_key'])) ?? '';
            if ($metaKey !== '' && !str_starts_with($metaKey, '_')) {
                $args['meta_key'] = $metaKey;
                if (isset($config['meta_value']) && is_scalar($config['meta_value']) && (string) $config['meta_value'] !== '') {
                    $args['meta_value'] = sanitize_text_field((string) $config['meta_value']);
                }
            }
        }
        return $args;
    }

    /**
     * @param array<string, mixed> $config
     * @return array{0: string, 1: string}
     */
    private function buildPagedLines(array $config, int $loopIdx, string $pagedVar, bool $paginate, bool $hasExplicitPaged): array
    {
        if ($hasExplicitPaged) {
            $pagedVal = max(1, (int) (is_numeric($config['paged'] ?? null) ? $config['paged'] : 1));
            return ["{$pagedVar} = {$pagedVal};\n", "\$rgmx_args_{$loopIdx}['paged'] = {$pagedVar};\n"];
        }
        if ($paginate) {
            return [
                "{$pagedVar} = function_exists('get_query_var') ? max(1, (int) get_query_var('paged'), (int) get_query_var('page')) : 1;\n",
                "\$rgmx_args_{$loopIdx}['paged'] = {$pagedVar};\n",
            ];
        }
        return ['', ''];
    }

    private function buildPaginationPhp(string $qVar, string $pagedVar, int $loopIdx): string
    {
        return "  if ({$qVar}->max_num_pages > 1 && function_exists('paginate_links')) {\n"
            . "    \$rgmx_links_{$loopIdx} = paginate_links(['total' => max(1, (int) {$qVar}->max_num_pages), 'current' => {$pagedVar}, 'type' => 'plain']);\n"
            . "    if (is_string(\$rgmx_links_{$loopIdx}) && \$rgmx_links_{$loopIdx} !== '') echo '<nav class=\"rgmx-query-pagination\" aria-label=\"Pagination\">' . \$rgmx_links_{$loopIdx} . '</nav>';\n"
            . "  }\n";
    }

    private function resolveSafeTag(ElementNode $node, string $default): string
    {
        $raw = $node->settings['tag'] ?? $default;
        if (is_string($raw)) {
            $tag = strtolower(trim($raw));
            if (in_array($tag, self::ALLOWED_HEADING_TAGS, true)) {
                return $tag;
            }
        }
        return $default;
    }

    /**
     * @param list<string> $baseClasses
     */
    private function renderRootAttrs(ElementNode $node, array $baseClasses): string
    {
        $classes = $baseClasses;
        $classes[] = 'rgmx-el-' . $node->name;
        if (isset($node->settings['_cssClasses']) && is_string($node->settings['_cssClasses'])) {
            $split = preg_split('/\s+/', trim($node->settings['_cssClasses']));
            foreach (is_array($split) ? $split : [] as $cls) {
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

        $attrs = array_merge([
            'id' => $htmlId,
            'data-rgmx-id' => $node->id,
            'class' => implode(' ', array_unique(array_filter($classes, static fn(string $c): bool => $c !== ''))),
        ], HtmlAttributeBuilder::extractCustomAttributes($node->settings));

        return HtmlAttributeBuilder::build($attrs);
    }
}
