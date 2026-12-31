<?php
declare(strict_types=1);

namespace Ragnamox\Exporter;

if (!defined('ABSPATH')) {
    exit;
}

use Ragnamox\Domain\ElementNode;
use Ragnamox\Rendering\ElementTreeRenderer;

/**
 * Compiles Ragnamox element trees for dynamic CPT templates (single/archive) into
 * WordPress PHP templates using nonce-protected tokens so user input is neutralized
 * before compiler-generated PHP tags are inserted.
 */
final class DynamicTemplatePhpCompiler
{
    /** @var list<string> */
    private const URL_CONTEXT_KEYS = ['href', 'src', 'url', 'action', 'formaction', 'xlink:href', 'redirect_url', 'webhook_url'];

    /** @var list<string> */
    private const ATTR_CONTEXT_KEYS = ['alt', 'title', 'placeholder', 'default_value', 'aria-label', 'loading_text'];

    private readonly DynamicTagPhpEmitter $tagEmitter;
    private readonly DynamicLoopPhpCompiler $loopCompiler;

    public function __construct(
        ?DynamicTagPhpEmitter $tagEmitter = null,
        ?DynamicLoopPhpCompiler $loopCompiler = null,
    ) {
        $this->tagEmitter = $tagEmitter ?? new DynamicTagPhpEmitter();
        $this->loopCompiler = $loopCompiler ?? new DynamicLoopPhpCompiler();
    }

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

        $tagResolver = fn(string $value, string $contextKey): string => $this->tokenizeDynamicTags($value, $contextKey, $registerToken);
        $elementOverride = fn(ElementNode $node, string $childrenHtml): ?string => $this->loopCompiler->compilePostElement($node, $registerToken);

        $loopCounter = 0;
        $loopOverride = fn(ElementNode $node, callable $renderBody): string => $this->loopCompiler->compileLoopNode($node, $renderBody, $registerToken, $loopCounter++);

        $rendered = $treeRenderer->renderWithDynamicResolver($elements, $tagResolver, $elementOverride, $loopOverride);
        if ($rendered === '') {
            return '';
        }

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

        $baseContext = $this->resolveBaseContext($lowerKey);
        $matches = [];
        $count = preg_match_all('/\{([a-zA-Z0-9_]+)(?::([^}]+))?\}/', $value, $matches, PREG_SET_ORDER | PREG_OFFSET_CAPTURE);
        if ($count === false || $count === 0) {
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
            $rawArgs = isset($m[2]) ? $m[2][0] : '';

            $out .= substr($value, $cursor, $offset - $cursor);
            $cursor = $offset + strlen($fullMatch);

            $context = $baseContext;
            $atHtmlAttrUrlStart = false;
            if ($scanHtmlAttrs) {
                $detected = HtmlAttrContextScanner::detect(substr($value, 0, $offset));
                $context = $detected['context'];
                $atHtmlAttrUrlStart = $detected['atUrlStart'];
            }

            $atUrlStart = $atHtmlAttrUrlStart || ($baseContext === 'url' && $offset <= $leadingWs);
            $isWholeUrl = ($context === 'url' && $baseContext === 'url' && $trimmedValue === $fullMatch);
            $phpInfo = $this->tagEmitter->emit($tag, $rawArgs, $context, $atUrlStart || $isWholeUrl);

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

        return $out . substr($value, $cursor);
    }

    private function resolveBaseContext(string $lowerKey): string
    {
        if (in_array($lowerKey, self::URL_CONTEXT_KEYS, true)) {
            return 'url';
        }
        if (in_array($lowerKey, self::ATTR_CONTEXT_KEYS, true) || str_starts_with($lowerKey, 'data-') || str_starts_with($lowerKey, 'aria-')) {
            return 'attr';
        }
        return 'html';
    }

    /**
     * @param callable(string, bool=): string $registerToken
     */
    private function tokenizeGalleryImages(string $value, callable $registerToken): string
    {
        $lines = preg_split('/(\r\n|\r|\n)/', $value, -1, PREG_SPLIT_DELIM_CAPTURE);
        if (!is_array($lines)) {
            $lines = [$value];
        }

        $result = '';
        foreach ($lines as $i => $segment) {
            if ($i % 2 === 1 || !str_contains($segment, '{')) {
                $result .= $segment;
                continue;
            }
            $parts = explode('|', $segment, 2);
            $urlPart = $this->tokenizeDynamicTags($parts[0], 'url', $registerToken);
            $result .= isset($parts[1])
                ? $urlPart . '|' . $this->tokenizeDynamicTags($parts[1], 'alt', $registerToken)
                : $urlPart;
        }
        return $result;
    }
}
