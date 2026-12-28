<?php
declare(strict_types=1);

namespace Ragnamox\Rendering;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\DynamicData\DynamicDataParser;
use Ragnamox\Elements\ElementRegistry;
use Ragnamox\Query\QueryLoopEngine;

final class ElementTreeRenderer
{
    public function __construct(
        private readonly ElementRegistry $registry,
        private readonly DynamicDataParser $dynamicData,
        private readonly QueryLoopEngine $queryLoop,
    ) {
    }

    private static int $currentOwnerPostId = 0;

    public static function currentOwnerPostId(): int
    {
        return self::$currentOwnerPostId;
    }

    /**
     * Render elements belonging to a specific post/template so embedded elements (e.g. FormElement)
     * know their owning post ID even inside header/footer/popup templates.
     *
     * @param list<array<string, mixed>> $elements
     */
    public function renderForPost(int $postId, array $elements): string
    {
        $prev = self::$currentOwnerPostId;
        self::$currentOwnerPostId = $postId;
        try {
            return $this->render($elements);
        } finally {
            self::$currentOwnerPostId = $prev;
        }
    }

    /**
     * @param list<array<string, mixed>> $elements
     */
    public function render(array $elements): string
    {
        if ($elements === []) {
            return '';
        }

        /** @var array<string, ElementNode> $byId */
        $byId = [];
        /** @var list<string> $rootIds */
        $rootIds = [];

        foreach ($elements as $raw) {
            if (!is_array($raw)) {
                continue;
            }
            $node = ElementNode::fromArray($raw);
            if ($node->id === '') {
                continue;
            }
            $byId[$node->id] = $node;
            if ($node->parent === '0') {
                $rootIds[] = $node->id;
            }
        }

        $html = '';
        foreach ($rootIds as $rootId) {
            $html .= $this->renderNode($rootId, $byId, []);
        }

        return $html;
    }

    private bool $inLoopItem = false;
    private int $loopDepth = 0;

    /** @var (callable(string, string): string)|null */
    private $dynamicTagOverride = null;

    /** @var (callable(ElementNode, string): ?string)|null */
    private $elementRenderOverride = null;

    /** @var (callable(ElementNode, callable(): string): string)|null */
    private $loopRenderOverride = null;

    /**
     * Render an element tree with custom dynamic-tag, element, and loop overrides (e.g. PHP template export).
     *
     * @param list<array<string, mixed>> $elements
     * @param callable(string, string): string $tagResolver
     * @param (callable(ElementNode, string): ?string)|null $elementOverride
     * @param (callable(ElementNode, callable(): string): string)|null $loopOverride
     */
    public function renderWithDynamicResolver(
        array $elements,
        callable $tagResolver,
        ?callable $elementOverride = null,
        ?callable $loopOverride = null,
    ): string {
        $prevTag = $this->dynamicTagOverride;
        $prevEl = $this->elementRenderOverride;
        $prevLoop = $this->loopRenderOverride;
        $this->dynamicTagOverride = $tagResolver;
        $this->elementRenderOverride = $elementOverride;
        $this->loopRenderOverride = $loopOverride;
        try {
            return $this->render($elements);
        } finally {
            $this->dynamicTagOverride = $prevTag;
            $this->elementRenderOverride = $prevEl;
            $this->loopRenderOverride = $prevLoop;
        }
    }

    /**
     * @param array<string, ElementNode> $byId
     * @param array<string, bool> $visited
     */
    private function renderNode(string $id, array $byId, array $visited): string
    {
        if (!isset($byId[$id]) || isset($visited[$id])) {
            return '';
        }

        $node = $byId[$id];
        if (!empty($node->settings['_hidden'])) {
            return '';
        }

        $visited[$id] = true;

        if (!empty($node->settings['_hasLoop']) && isset($node->settings['_query']) && is_array($node->settings['_query'])) {
            if ($this->loopRenderOverride !== null) {
                $renderBody = fn(): string => $this->renderSingleInstance($node, $byId, $visited);
                return ($this->loopRenderOverride)($node, $renderBody);
            }
            return $this->renderLoopedNode($node, $byId, $visited);
        }

        if ($this->dynamicTagOverride === null && !(new ElementConditionEvaluator())->shouldRender($node->settings)) {
            return '';
        }

        return $this->renderSingleInstance($node, $byId, $visited);
    }

    /**
     * @param array<string, ElementNode> $byId
     * @param array<string, bool> $visited
     */
    private function renderLoopedNode(ElementNode $node, array $byId, array $visited): string
    {
        $queryConfig = is_array($node->settings['_query']) ? $node->settings['_query'] : [];
        $result = $this->queryLoop->queryPostsWithMeta($queryConfig);
        $postIds = $result['ids'];
        if ($postIds === []) {
            $emptyText = isset($queryConfig['empty_text']) && is_string($queryConfig['empty_text']) ? trim($queryConfig['empty_text']) : '';
            return $emptyText !== '' ? '<p class="rgmx-query-empty">' . esc_html($emptyText) . '</p>' : '';
        }

        global $post;
        $previousPost = $post;
        $output = '';
        $conditionEval = new ElementConditionEvaluator();
        $this->loopDepth++;
        $prevInLoopItem = $this->inLoopItem;
        $this->inLoopItem = true;

        try {
            foreach ($postIds as $loopPostId) {
                $loopPost = get_post($loopPostId);
                if ($loopPost === null) {
                    continue;
                }
                $post = $loopPost;
                setup_postdata($loopPost);
                // Evaluate _conditions inside the loop post context so custom_field/woo_in_stock/etc. match each item.
                if (!$conditionEval->shouldRender($node->settings)) {
                    continue;
                }
                $output .= $this->renderSingleInstance($node, $byId, $visited, $loopPostId);
            }
        } finally {
            $this->inLoopItem = $prevInLoopItem;
            $this->loopDepth--;
            $post = $previousPost;
            if ($previousPost instanceof \WP_Post) {
                setup_postdata($previousPost);
            } else {
                wp_reset_postdata();
            }
        }

        if (!empty($queryConfig['paginate']) && $result['max_num_pages'] > 1 && function_exists('paginate_links')) {
            $links = paginate_links([
                'total' => $result['max_num_pages'],
                'current' => $result['current_page'],
                'type' => 'plain',
            ]);
            if (is_string($links) && $links !== '') {
                $output .= '<nav class="rgmx-query-pagination" aria-label="Pagination">' . $links . '</nav>';
            }
        }

        return $output;
    }

    /**
     * @param array<string, ElementNode> $byId
     * @param array<string, bool> $visited
     */
    private function renderSingleInstance(ElementNode $node, array $byId, array $visited, int $loopIndex = 0): string
    {
        $childrenHtml = '';
        foreach ($node->children as $childId) {
            $childrenHtml .= $this->renderNode($childId, $byId, $visited);
        }

        $element = $this->registry->get($node->name);
        if ($element === null) {
            return $childrenHtml;
        }

        $settings = $this->resolveDynamicSettings($node->settings);
        if (($this->inLoopItem || $loopIndex > 0) && empty($settings['_cssId'])) {
            $suffix = $loopIndex > 0 ? $loopIndex : (int) get_the_ID();
            $baseHtmlId = isset($settings['_renderHtmlId']) && is_string($settings['_renderHtmlId']) && $settings['_renderHtmlId'] !== ''
                ? $settings['_renderHtmlId']
                : $node->id;
            $settings['_renderHtmlId'] = $baseHtmlId . '-loop-' . $suffix;
            $settings['_cssClasses'] = trim((isset($settings['_cssClasses']) && is_string($settings['_cssClasses']) ? $settings['_cssClasses'] : '') . ' rgmx-el-' . $node->id);
        }

        $resolvedNode = new ElementNode(
            id: $node->id,
            name: $node->name,
            parent: $node->parent,
            children: $node->children,
            label: $node->label,
            settings: $settings,
        );

        if ($this->elementRenderOverride !== null) {
            $overridden = ($this->elementRenderOverride)($resolvedNode, $childrenHtml);
            if ($overridden !== null) {
                return $overridden;
            }
        }

        return $element->render($resolvedNode, $childrenHtml);
    }

    /**
     * @param array<string, mixed> $settings
     * @return array<string, mixed>
     */
    private function resolveDynamicSettings(array $settings, string $parentKey = ''): array
    {
        foreach ($settings as $key => $value) {
            if ($key === 'js' || $key === 'css' || $key === 'php' || $key === 'php_signature' || $key === 'execute_php') {
                continue;
            }
            if (is_string($value) && str_contains($value, '{')) {
                if ($this->dynamicTagOverride !== null) {
                    $contextKey = ($parentKey === '_attributes' && $key === 'value' && isset($settings['name']) && is_string($settings['name']))
                        ? $settings['name']
                        : (string) $key;
                    $settings[$key] = ($this->dynamicTagOverride)($value, $contextKey);
                } else {
                    $settings[$key] = $this->dynamicData->parse($value);
                }
            } elseif (is_array($value)) {
                $nextParent = $key === '_attributes' || $parentKey === '_attributes' ? '_attributes' : (string) $key;
                $settings[$key] = $this->resolveDynamicSettings($value, $nextParent);
            }
        }

        return $settings;
    }
}
