<?php
declare(strict_types=1);

namespace Ragnamox\Exporter;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Rendering\ElementTreeRenderer;
use Ragnamox\Rendering\HtmlAttributeBuilder;

/**
 * Compiles Ragnamox element trees for dynamic CPT templates (single/archive) into
 * WordPress PHP templates using nonce-protected tokens so user input is neutralized
 * before compiler-generated PHP tags are inserted.
 */
final class DynamicTemplatePhpCompiler
{
    /** @var list<string> */
    private const ALLOWED_HEADING_TAGS = [
        'section', 'div', 'article', 'aside', 'header', 'footer', 'main', 'nav', 'ul', 'ol', 'li',
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'a', 'button', 'figure', 'figcaption',
    ];

    /** @var list<string> */
    private const URL_CONTEXT_KEYS = ['href', 'src', 'url', 'action', 'formaction', 'xlink:href', 'redirect_url', 'webhook_url'];

    /** @var list<string> */
    private const ATTR_CONTEXT_KEYS = ['alt', 'title', 'placeholder', 'default_value', 'aria-label', 'loading_text'];

    /** @var list<string> */
    private const HTML_URL_ATTRS = ['href', 'src', 'action', 'formaction', 'xlink:href', 'poster', 'data'];

    /**
     * @param list<array<string, mixed>> $elements
     */
    public function compile(ElementTreeRenderer $treeRenderer, array $elements, bool $wrapInLoop = true): string
    {
        if ($elements === []) {
            return '';
        }

        $nonce = bin2hex(random_bytes(8));
        /** @var array<string, string> $tokenMap */
        $tokenMap = [];
        $counter = 0;

        $registerToken = static function (string $phpSnippet, bool $urlSafe = false) use (&$tokenMap, &$counter, $nonce): string {
            $idx = $counter++;
            $token = $urlSafe
                ? 'https://rgmxdyn.invalid/' . $nonce . 'x' . $idx . 'end'
                : 'rgmxdyn' . $nonce . 'x' . $idx . 'end';
            $tokenMap[$token] = $phpSnippet;
            return $token;
        };

        $tagResolver = function (string $value, string $contextKey) use ($registerToken): string {
            return $this->tokenizeDynamicTags($value, $contextKey, $registerToken);
        };

        $elementOverride = function (ElementNode $node, string $childrenHtml) use ($registerToken): ?string {
            return $this->compileWpPostElement($node, $registerToken);
        };

        $loopCounter = 0;
        $loopOverride = function (ElementNode $node, callable $renderBody) use ($registerToken, &$loopCounter): string {
            return $this->compileLoopNode($node, $renderBody, $registerToken, $loopCounter++);
        };

        $rendered = $treeRenderer->renderWithDynamicResolver($elements, $tagResolver, $elementOverride, $loopOverride);
        if ($rendered === '') {
            return '';
        }

        // Neutralize any raw PHP tags originating from user content BEFORE restoring compiler tokens.
        $safeHtml = self::neutralizePhp($rendered);
        $compiled = $tokenMap === [] ? $safeHtml : strtr($safeHtml, $tokenMap);

        if (!$wrapInLoop) {
            return $compiled;
        }

        return "<?php if (have_posts()) : while (have_posts()) : the_post(); ?>\n"
            . $compiled
            . "\n<?php endwhile; endif; ?>";
    }

    public static function neutralizePhp(string $html): string
    {
        return preg_replace('/<\?(?:php|=)?/i', '&lt;?', $html) ?? '';
    }

    /**
     * @param callable(string, bool=): string $registerToken
     */
    private function tokenizeDynamicTags(string $value, string $contextKey, callable $registerToken): string
    {
        if (!str_contains($value, '{')) {
            return $value;
        }

        $lowerKey = strtolower($contextKey);
        if ($lowerKey === 'images') {
            return $this->tokenizeGalleryImages($value, $registerToken);
        }

        $baseContext = in_array($lowerKey, self::URL_CONTEXT_KEYS, true)
            ? 'url'
            : (in_array($lowerKey, self::ATTR_CONTEXT_KEYS, true) || str_starts_with($lowerKey, 'data-') || str_starts_with($lowerKey, 'aria-')
                ? 'attr'
                : 'html');

        $matches = [];
        $count = preg_match_all('/\{([a-zA-Z0-9_]+)(?::([^}]+))?\}/', $value, $matches, PREG_SET_ORDER | PREG_OFFSET_CAPTURE);
        if (!$count) {
            return $value;
        }

        $out = '';
        $cursor = 0;
        $trimmedValue = trim($value);
        $leadingWs = strlen($value) - strlen(ltrim($value));
        $scanHtmlAttrs = ($baseContext === 'html' && str_contains($value, '<'));

        foreach ($matches as $m) {
            $fullMatch = $m[0][0];
            $offset = $m[0][1];
            $tag = $m[1][0];
            $rawArgs = $m[2][0] ?? '';

            $out .= substr($value, $cursor, $offset - $cursor);
            $cursor = $offset + strlen($fullMatch);

            $context = $baseContext;
            $atHtmlAttrUrlStart = false;
            if ($scanHtmlAttrs) {
                $detected = $this->detectHtmlAttrContext(substr($value, 0, $offset));
                $context = $detected['context'];
                $atHtmlAttrUrlStart = $detected['atUrlStart'];
            }

            $atUrlStart = $atHtmlAttrUrlStart || ($baseContext === 'url' && $offset <= $leadingWs);
            $isWholeUrl = ($context === 'url' && $baseContext === 'url' && $trimmedValue === $fullMatch);
            $phpInfo = $this->compileTagToPhp($tag, $rawArgs, $context, $atUrlStart || $isWholeUrl);

            if ($phpInfo === null) {
                $out .= $fullMatch;
                continue;
            }

            [$phpSnippet, $needsUrlSafeToken] = $phpInfo;
            if ($phpSnippet === '') {
                continue;
            }
            $out .= $registerToken($phpSnippet, $needsUrlSafeToken);
        }

        $out .= substr($value, $cursor);
        return $out;
    }

    /**
     * Tokenize `image-gallery` multi-line `url|alt` entries with URL context for src and attr context for alt.
     *
     * @param callable(string, bool=): string $registerToken
     */
    private function tokenizeGalleryImages(string $value, callable $registerToken): string
    {
        $lines = preg_split('/(\r\n|\r|\n)/', $value, -1, PREG_SPLIT_DELIM_CAPTURE) ?: [$value];
        $result = '';
        foreach ($lines as $i => $segment) {
            if ($i % 2 === 1) {
                $result .= $segment;
                continue;
            }
            if (!str_contains($segment, '{')) {
                $result .= $segment;
                continue;
            }
            $parts = explode('|', $segment, 2);
            $urlPart = $this->tokenizeDynamicTags($parts[0], 'url', $registerToken);
            if (isset($parts[1])) {
                $altPart = $this->tokenizeDynamicTags($parts[1], 'alt', $registerToken);
                $result .= $urlPart . '|' . $altPart;
            } else {
                $result .= $urlPart;
            }
        }
        return $result;
    }

    /**
     * Scan an HTML fragment prefix to determine whether the cursor is inside a quoted/unquoted tag attribute.
     *
     * @return array{context: 'html'|'attr'|'url', atUrlStart: bool}
     */
    private function detectHtmlAttrContext(string $before): array
    {
        $len = strlen($before);
        $i = 0;
        $inTag = false;

        while ($i < $len) {
            if (!$inTag) {
                $lt = strpos($before, '<', $i);
                if ($lt === false) {
                    return ['context' => 'html', 'atUrlStart' => false];
                }
                if (substr($before, $lt, 4) === '<!--') {
                    $commentEnd = strpos($before, '-->', $lt + 4);
                    if ($commentEnd === false) {
                        return ['context' => 'html', 'atUrlStart' => false];
                    }
                    $i = $commentEnd + 3;
                    continue;
                }
                $next = $before[$lt + 1] ?? '';
                if ($next === '/' || !ctype_alpha($next)) {
                    $gt = strpos($before, '>', $lt + 1);
                    if ($gt === false) {
                        return ['context' => 'html', 'atUrlStart' => false];
                    }
                    $i = $gt + 1;
                    continue;
                }
                // Skip tag name.
                $i = $lt + 1;
                while ($i < $len && (ctype_alnum($before[$i]) || $before[$i] === '-' || $before[$i] === ':' || $before[$i] === '_')) {
                    $i++;
                }
                $inTag = true;
                continue;
            }

            // Inside an opening tag: skip whitespace.
            while ($i < $len && ctype_space($before[$i])) {
                $i++;
            }
            if ($i >= $len) {
                return ['context' => 'html', 'atUrlStart' => false];
            }
            if ($before[$i] === '>') {
                $inTag = false;
                $i++;
                continue;
            }
            if ($before[$i] === '/' && ($before[$i + 1] ?? '') === '>') {
                $inTag = false;
                $i += 2;
                continue;
            }

            // Read attribute name.
            $nameStart = $i;
            while ($i < $len && (ctype_alnum($before[$i]) || $before[$i] === '-' || $before[$i] === ':' || $before[$i] === '_' || $before[$i] === '.')) {
                $i++;
            }
            if ($i === $nameStart) {
                $i++;
                continue;
            }
            $attrName = strtolower(substr($before, $nameStart, $i - $nameStart));

            while ($i < $len && ctype_space($before[$i])) {
                $i++;
            }
            if ($i >= $len || $before[$i] !== '=') {
                continue;
            }
            $i++; // skip '='
            while ($i < $len && ctype_space($before[$i])) {
                $i++;
            }
            if ($i >= $len) {
                $isUrl = in_array($attrName, self::HTML_URL_ATTRS, true);
                return ['context' => $isUrl ? 'url' : 'attr', 'atUrlStart' => $isUrl];
            }

            $ch = $before[$i];
            if ($ch === '"' || $ch === "'") {
                $valStart = $i + 1;
                $endQuote = strpos($before, $ch, $valStart);
                if ($endQuote === false) {
                    $valPrefix = substr($before, $valStart);
                    $isUrl = in_array($attrName, self::HTML_URL_ATTRS, true);
                    return ['context' => $isUrl ? 'url' : 'attr', 'atUrlStart' => $isUrl && ltrim($valPrefix) === ''];
                }
                $i = $endQuote + 1;
            } else {
                $valStart = $i;
                while ($i < $len && !ctype_space($before[$i]) && $before[$i] !== '>') {
                    $i++;
                }
                if ($i >= $len) {
                    $valPrefix = substr($before, $valStart);
                    $isUrl = in_array($attrName, self::HTML_URL_ATTRS, true);
                    return ['context' => $isUrl ? 'url' : 'attr', 'atUrlStart' => $isUrl && $valPrefix === ''];
                }
            }
        }

        return ['context' => 'html', 'atUrlStart' => false];
    }

    /**
     * @return array{0: string, 1: bool}|null  [phpSnippet, needsUrlSafeToken]
     */
    private function compileTagToPhp(string $tag, string $rawArgs, string $context, bool $atUrlStart): ?array
    {
        $isUrlContext = ($context === 'url');
        $isAttrContext = ($context === 'attr');
        $useUrlSafe = ($isUrlContext && $atUrlStart);

        $wrapScalar = static function (string $expr) use ($isUrlContext, $isAttrContext, $atUrlStart): string {
            if ($isUrlContext) {
                return $atUrlStart ? "<?php echo esc_url({$expr}); ?>" : "<?php echo rawurlencode({$expr}); ?>";
            }
            if ($isAttrContext) {
                return "<?php echo esc_attr({$expr}); ?>";
            }
            return "<?php echo esc_html({$expr}); ?>";
        };

        if ($tag === 'post_title') {
            if ($isUrlContext && !$atUrlStart) {
                return ["<?php echo rawurlencode(html_entity_decode((string) get_the_title(), ENT_QUOTES | ENT_HTML5, 'UTF-8')); ?>", false];
            }
            return [$wrapScalar('(string) get_the_title()'), $useUrlSafe];
        }

        if ($tag === 'post_excerpt') {
            if ($isUrlContext) {
                return [$atUrlStart ? '' : "<?php echo rawurlencode(html_entity_decode(wp_strip_all_tags(get_the_excerpt()), ENT_QUOTES | ENT_HTML5, 'UTF-8')); ?>", false];
            }
            if ($isAttrContext) {
                return ['<?php echo esc_attr(wp_strip_all_tags(get_the_excerpt())); ?>', false];
            }
            return ['<?php echo wp_kses_post(get_the_excerpt()); ?>', false];
        }

        if ($tag === 'post_url') {
            if ($isUrlContext) {
                return [
                    $atUrlStart ? '<?php echo esc_url((string) get_permalink()); ?>' : '<?php echo rawurlencode((string) get_permalink()); ?>',
                    $atUrlStart,
                ];
            }
            if ($isAttrContext) {
                return ['<?php echo esc_attr(esc_url_raw((string) get_permalink())); ?>', false];
            }
            return ['<?php echo esc_url((string) get_permalink()); ?>', true];
        }

        if ($tag === 'post_id') {
            return [$wrapScalar('(string) get_the_ID()'), false];
        }

        if ($tag === 'site_title') {
            if ($isUrlContext && !$atUrlStart) {
                return ["<?php echo rawurlencode(html_entity_decode((string) get_bloginfo('name'), ENT_QUOTES | ENT_HTML5, 'UTF-8')); ?>", false];
            }
            return [$wrapScalar("(string) get_bloginfo('name')"), $useUrlSafe];
        }

        if ($tag === 'site_url') {
            if ($isUrlContext) {
                return [
                    $atUrlStart ? "<?php echo esc_url(home_url('/')); ?>" : "<?php echo rawurlencode(home_url('/')); ?>",
                    $atUrlStart,
                ];
            }
            if ($isAttrContext) {
                return ["<?php echo esc_attr(esc_url_raw(home_url('/'))); ?>", false];
            }
            return ["<?php echo esc_url(home_url('/')); ?>", true];
        }

        if ($tag === 'current_year') {
            return [$wrapScalar("gmdate('Y')"), false];
        }

        if ($tag === 'post_meta') {
            $metaKey = trim(explode(':', $rawArgs)[0] ?? '');
            if ($metaKey === '' || str_starts_with($metaKey, '_') || !preg_match('/^[a-zA-Z0-9][a-zA-Z0-9_.:-]*$/', $metaKey)) {
                return ['', false];
            }
            $keyLiteral = var_export($metaKey, true);
            $metaExpr = "(static function (mixed \$v): string { return is_array(\$v) ? implode(', ', array_filter(array_map(static fn(\$i): string => is_scalar(\$i) ? trim((string) \$i) : '', \$v), static fn(string \$s): bool => \$s !== '')) : (is_scalar(\$v) ? (string) \$v : ''); })(get_post_meta(get_the_ID(), {$keyLiteral}, true))";
            if ($isUrlContext) {
                $scalarExpr = "(static function (mixed \$v): string { return is_scalar(\$v) ? (string) \$v : ''; })(get_post_meta(get_the_ID(), {$keyLiteral}, true))";
                return [
                    $atUrlStart ? "<?php echo esc_url({$scalarExpr}); ?>" : "<?php echo rawurlencode({$scalarExpr}); ?>",
                    $atUrlStart,
                ];
            }
            return [$wrapScalar($metaExpr), false];
        }

        if ($tag === 'woo_price') {
            $expr = "(function_exists('wc_get_product') && (\$p = wc_get_product(get_the_ID())) && method_exists(\$p, 'get_price_html')) ? (string) \$p->get_price_html() : ''";
            if ($isUrlContext) {
                return [$atUrlStart ? '' : "<?php echo rawurlencode(wp_strip_all_tags({$expr})); ?>", false];
            }
            if ($isAttrContext) {
                return ["<?php echo esc_attr(wp_strip_all_tags({$expr})); ?>", false];
            }
            return ["<?php echo wp_kses_post({$expr}); ?>", false];
        }

        if ($tag === 'woo_sku') {
            $expr = "(function_exists('wc_get_product') && (\$p = wc_get_product(get_the_ID())) && method_exists(\$p, 'get_sku')) ? (string) \$p->get_sku() : ''";
            return [$wrapScalar($expr), false];
        }

        if ($tag === 'woo_stock') {
            $expr = "(function_exists('wc_get_product') && (\$p = wc_get_product(get_the_ID())) && method_exists(\$p, 'is_in_stock')) ? (\$p->is_in_stock() ? __('In stock', 'ragnamox') : __('Out of stock', 'ragnamox')) : ''";
            return [$wrapScalar($expr), false];
        }

        return null;
    }

    /**
     * Compile dedicated WordPress post elements into dynamic loop-safe PHP markup.
     *
     * @param callable(string, bool=): string $registerToken
     */
    private function compileWpPostElement(ElementNode $node, callable $registerToken): ?string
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
     * @param callable(string, bool=): string $registerToken
     */
    private function compilePostMetaElement(ElementNode $node, callable $registerToken): string
    {
        $showAuthor = !array_key_exists('show_author', $node->settings) || !empty($node->settings['show_author']);
        $showDate = !array_key_exists('show_date', $node->settings) || !empty($node->settings['show_date']);
        $showCats = !empty($node->settings['show_categories']);
        if (!$showAuthor && !$showDate && !$showCats) {
            return '';
        }

        $sep = isset($node->settings['separator']) && is_string($node->settings['separator']) ? trim($node->settings['separator']) : '·';
        $sepHtml = ' <span class="rgmx-meta-sep" aria-hidden="true">' . esc_html($sep) . '</span> ';
        $sepLiteral = var_export($sepHtml, true);
        $openTagLiteral = var_export('<div' . $this->renderRootAttrs($node, ['rgmx-post-meta']) . '>', true);

        $blocks = [];
        if ($showAuthor) {
            $blocks[] = "  if (function_exists('get_the_author')) {\n"
                . "    \$author = get_the_author();\n"
                . "    if (\$author !== '') \$parts[] = '<span class=\"rgmx-meta-author\">' . esc_html(\$author) . '</span>';\n"
                . "  }\n";
        }
        if ($showDate) {
            $blocks[] = "  if (function_exists('get_the_date')) {\n"
                . "    \$date = get_the_date();\n"
                . "    if (is_string(\$date) && \$date !== '') \$parts[] = sprintf('<time class=\"rgmx-meta-date\" datetime=\"%s\">%s</time>', esc_attr((string) get_the_date('c')), esc_html(\$date));\n"
                . "  }\n";
        }
        if ($showCats) {
            $blocks[] = "  if (function_exists('get_the_category_list')) {\n"
                . "    \$cats = get_the_category_list(', ');\n"
                . "    if (is_string(\$cats) && \$cats !== '') \$parts[] = '<span class=\"rgmx-meta-cats\">' . wp_kses_post(\$cats) . '</span>';\n"
                . "  }\n";
        }

        $php = "<?php\n"
            . "\$rgmx_meta = (static function (): string {\n"
            . "  \$parts = [];\n"
            . implode('', $blocks)
            . "  return \$parts === [] ? '' : implode({$sepLiteral}, \$parts);\n"
            . "})();\n"
            . "if (\$rgmx_meta !== '') echo {$openTagLiteral} . \$rgmx_meta . '</div>';\n"
            . "?>";

        return $registerToken($php);
    }

    /**
     * Compile a `_hasLoop` node into a runtime WordPress WP_Query loop with nested-loop safety.
     *
     * @param callable(): string $renderBody
     * @param callable(string, bool=): string $registerToken
     */
    private function compileLoopNode(ElementNode $node, callable $renderBody, callable $registerToken, int $loopIdx): string
    {
        $itemHtml = $renderBody();
        $config = isset($node->settings['_query']) && is_array($node->settings['_query']) ? $node->settings['_query'] : [];
        $emptyText = isset($config['empty_text']) && is_string($config['empty_text']) ? trim($config['empty_text']) : '';

        if ($itemHtml === '' && $emptyText === '') {
            return '';
        }

        $paginate = !empty($config['paginate']);
        $hasExplicitPaged = isset($config['paged']) && is_numeric($config['paged']);
        $args = [
            'post_type' => isset($config['post_type']) && is_string($config['post_type']) ? sanitize_key($config['post_type']) : 'post',
            'post_status' => 'publish',
            'posts_per_page' => isset($config['posts_per_page']) && is_numeric($config['posts_per_page'])
                ? max(1, min(100, (int) $config['posts_per_page']))
                : 10,
            'orderby' => isset($config['orderby']) && is_string($config['orderby']) ? sanitize_key($config['orderby']) : 'date',
            'order' => (isset($config['order']) && strtoupper((string) $config['order']) === 'ASC') ? 'ASC' : 'DESC',
            'no_found_rows' => !$paginate,
        ];

        if (!$paginate && isset($config['offset']) && is_numeric($config['offset']) && (int) $config['offset'] > 0) {
            $args['offset'] = (int) $config['offset'];
        }
        if (!empty($config['taxonomy']) && is_string($config['taxonomy']) && !empty($config['term']) && is_string($config['term'])) {
            $terms = array_values(array_filter(array_map('sanitize_title', explode(',', $config['term']))));
            if ($terms !== []) {
                $args['tax_query'] = [[
                    'taxonomy' => sanitize_key($config['taxonomy']),
                    'field' => 'slug',
                    'terms' => $terms,
                ]];
            }
        }
        if (!empty($config['meta_key']) && is_string($config['meta_key'])) {
            $metaKey = preg_replace('/[^a-zA-Z0-9_\-]/', '', trim($config['meta_key'])) ?? '';
            if ($metaKey !== '' && !str_starts_with($metaKey, '_')) {
                $args['meta_key'] = $metaKey;
                if (isset($config['meta_value']) && is_scalar($config['meta_value']) && (string) $config['meta_value'] !== '') {
                    $args['meta_value'] = sanitize_text_field((string) $config['meta_value']);
                }
            }
        }

        $qVar = '$rgmx_q_' . $loopIdx;
        $prevVar = '$rgmx_prev_post_' . $loopIdx;
        $pagedVar = '$rgmx_paged_' . $loopIdx;
        $argsCode = var_export($args, true);

        $pagedInit = '';
        $pagedAssign = '';
        if ($hasExplicitPaged) {
            $pagedVal = max(1, (int) $config['paged']);
            $pagedInit = "{$pagedVar} = {$pagedVal};\n";
            $pagedAssign = "\$rgmx_args_{$loopIdx}['paged'] = {$pagedVar};\n";
        } elseif ($paginate) {
            $pagedInit = "{$pagedVar} = function_exists('get_query_var') ? max(1, (int) get_query_var('paged'), (int) get_query_var('page')) : 1;\n";
            $pagedAssign = "\$rgmx_args_{$loopIdx}['paged'] = {$pagedVar};\n";
        }

        $openPhp = "<?php\n"
            . "{$prevVar} = \$GLOBALS['post'] ?? null;\n"
            . $pagedInit
            . "\$rgmx_args_{$loopIdx} = {$argsCode};\n"
            . $pagedAssign
            . "{$qVar} = new WP_Query(\$rgmx_args_{$loopIdx});\n"
            . "if ({$qVar}->have_posts()) :\n"
            . "  while ({$qVar}->have_posts()) : {$qVar}->the_post();\n"
            . "?>\n";

        $paginationPhp = '';
        if ($paginate) {
            $paginationPhp = "  if ({$qVar}->max_num_pages > 1 && function_exists('paginate_links')) {\n"
                . "    \$rgmx_links_{$loopIdx} = paginate_links(['total' => max(1, (int) {$qVar}->max_num_pages), 'current' => {$pagedVar}, 'type' => 'plain']);\n"
                . "    if (is_string(\$rgmx_links_{$loopIdx}) && \$rgmx_links_{$loopIdx} !== '') echo '<nav class=\"rgmx-query-pagination\" aria-label=\"Pagination\">' . \$rgmx_links_{$loopIdx} . '</nav>';\n"
                . "  }\n";
        }

        $postLoopCleanup = "\n<?php\n"
            . "  endwhile;\n"
            . "  \$GLOBALS['post'] = {$prevVar};\n"
            . "  if ({$prevVar} instanceof \\WP_Post) { setup_postdata({$prevVar}); } else { wp_reset_postdata(); }\n"
            . $paginationPhp;

        if ($emptyText !== '') {
            $emptyMid = $registerToken($postLoopCleanup . "else :\n?>\n");
            $emptyEnd = $registerToken("\n<?php\nendif;\n?>");
            return $registerToken($openPhp) . $itemHtml . $emptyMid . '<p class="rgmx-query-empty">' . esc_html($emptyText) . '</p>' . $emptyEnd;
        }

        return $registerToken($openPhp) . $itemHtml . $registerToken($postLoopCleanup . "endif;\n?>");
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

        $attrs = array_merge([
            'id' => $htmlId,
            'data-rgmx-id' => $node->id,
            'class' => implode(' ', array_unique(array_filter($classes))),
        ], HtmlAttributeBuilder::extractCustomAttributes($node->settings));

        return HtmlAttributeBuilder::build($attrs);
    }
}
