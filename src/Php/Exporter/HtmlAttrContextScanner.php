<?php
declare(strict_types=1);

namespace Ragnamox\Exporter;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Scans an HTML prefix to classify whether a dynamic tag cursor sits in HTML text,
 * a generic quoted/unquoted attribute, or a URL attribute.
 */
final class HtmlAttrContextScanner
{
    /** @var list<string> */
    private const HTML_URL_ATTRS = ['href', 'src', 'action', 'formaction', 'xlink:href', 'poster', 'data'];

    /**
     * @return array{context: 'html'|'attr'|'url', atUrlStart: bool}
     */
    public static function detect(string $before): array
    {
        $len = strlen($before);
        $i = 0;
        $inTag = false;

        while ($i < $len) {
            if (!$inTag) {
                $next = self::advanceOutsideTag($before, $i, $len);
                if ($next === null) {
                    return ['context' => 'html', 'atUrlStart' => false];
                }
                [$i, $inTag] = $next;
                continue;
            }

            $inside = self::advanceInsideTag($before, $i, $len);
            if (isset($inside['context'])) {
                /** @var array{context: 'html'|'attr'|'url', atUrlStart: bool} $inside */
                return $inside;
            }
            /** @var array{0: int, 1: bool} $inside */
            [$i, $inTag] = $inside;
        }

        return ['context' => 'html', 'atUrlStart' => false];
    }

    /**
     * @return array{0: int, 1: bool}|null
     */
    private static function advanceOutsideTag(string $before, int $i, int $len): ?array
    {
        $lt = strpos($before, '<', $i);
        if ($lt === false) {
            return null;
        }
        if (substr($before, $lt, 4) === '<!--') {
            $commentEnd = strpos($before, '-->', $lt + 4);
            return $commentEnd === false ? null : [$commentEnd + 3, false];
        }
        $next = $before[$lt + 1] ?? '';
        if ($next === '/' || !ctype_alpha($next)) {
            $gt = strpos($before, '>', $lt + 1);
            return $gt === false ? null : [$gt + 1, false];
        }
        $pos = $lt + 1;
        while ($pos < $len && self::isNameChar($before[$pos], false)) {
            $pos++;
        }
        return [$pos, true];
    }

    /**
     * @return array{0: int, 1: bool}|array{context: 'html'|'attr'|'url', atUrlStart: bool}
     */
    private static function advanceInsideTag(string $before, int $i, int $len): array
    {
        $i = self::skipSpaces($before, $i, $len);
        if ($i >= $len) {
            return ['context' => 'html', 'atUrlStart' => false];
        }
        if ($before[$i] === '>') {
            return [$i + 1, false];
        }
        if ($before[$i] === '/' && ($before[$i + 1] ?? '') === '>') {
            return [$i + 2, false];
        }

        $nameStart = $i;
        while ($i < $len && self::isNameChar($before[$i], true)) {
            $i++;
        }
        if ($i === $nameStart) {
            return [$i + 1, true];
        }
        $attrName = strtolower(substr($before, $nameStart, $i - $nameStart));
        $i = self::skipSpaces($before, $i, $len);
        if ($i >= $len || $before[$i] !== '=') {
            return [$i, true];
        }
        $i = self::skipSpaces($before, $i + 1, $len);
        if ($i >= $len) {
            $isUrl = in_array($attrName, self::HTML_URL_ATTRS, true);
            return ['context' => $isUrl ? 'url' : 'attr', 'atUrlStart' => $isUrl];
        }

        return self::consumeAttrValue($before, $i, $len, $attrName);
    }

    /**
     * @return array{0: int, 1: bool}|array{context: 'html'|'attr'|'url', atUrlStart: bool}
     */
    private static function consumeAttrValue(string $before, int $i, int $len, string $attrName): array
    {
        $ch = $before[$i];
        $isUrl = in_array($attrName, self::HTML_URL_ATTRS, true);
        if ($ch === '"' || $ch === "'") {
            $valStart = $i + 1;
            $endQuote = strpos($before, $ch, $valStart);
            if ($endQuote === false) {
                return ['context' => $isUrl ? 'url' : 'attr', 'atUrlStart' => $isUrl && ltrim(substr($before, $valStart)) === ''];
            }
            return [$endQuote + 1, true];
        }

        $valStart = $i;
        while ($i < $len && !ctype_space($before[$i]) && $before[$i] !== '>') {
            $i++;
        }
        if ($i >= $len) {
            return ['context' => $isUrl ? 'url' : 'attr', 'atUrlStart' => $isUrl && substr($before, $valStart) === ''];
        }
        return [$i, true];
    }

    private static function skipSpaces(string $str, int $i, int $len): int
    {
        while ($i < $len && ctype_space($str[$i])) {
            $i++;
        }
        return $i;
    }

    private static function isNameChar(string $ch, bool $allowDot): bool
    {
        return ctype_alnum($ch) || $ch === '-' || $ch === ':' || $ch === '_' || ($allowDot && $ch === '.');
    }
}
