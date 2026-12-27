<?php
declare(strict_types=1);

namespace Ragnamok\Styling;


if (!defined('ABSPATH')) {
    exit;
}
use DOMDocument;
use DOMElement;
use DOMNode;

final class SvgSanitizer
{
    /** @var list<string> */
    private const ALLOWED_TAGS = [
        'svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon',
        'defs', 'lineargradient', 'radialgradient', 'stop', 'clippath', 'mask', 'title', 'desc', 'symbol', 'use',
    ];

    /** @var list<string> */
    private const ALLOWED_ATTRS = [
        'xmlns', 'viewbox', 'width', 'height', 'fill', 'stroke', 'stroke-width', 'stroke-linecap',
        'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-opacity', 'fill-opacity',
        'fill-rule', 'clip-rule', 'opacity', 'transform', 'd', 'cx', 'cy', 'r', 'rx', 'ry',
        'x', 'y', 'x1', 'y1', 'x2', 'y2', 'points', 'id', 'class', 'role', 'aria-hidden', 'aria-label',
        'offset', 'stop-color', 'stop-opacity', 'gradientunits', 'gradienttransform', 'preserveaspectratio',
        'clip-path', 'mask', 'href', 'xlink:href',
    ];

    /**
     * Sanitize SVG markup using a strict DOMDocument element & attribute allowlist.
     */
    public function sanitize(string $svg): string
    {
        $svg = trim($svg);
        if ($svg === '') {
            return '';
        }

        if (!class_exists(DOMDocument::class)) {
            return '';
        }

        // Reject DTD / entity declarations before XML parsing to prevent XXE/billion-laughs attacks.
        if (preg_match('/<!\s*(DOCTYPE|ENTITY)\b/i', $svg) === 1) {
            return '';
        }

        $prev = libxml_use_internal_errors(true);
        $doc = new DOMDocument('1.0', 'UTF-8');
        $loaded = $doc->loadXML($svg, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
        libxml_clear_errors();
        libxml_use_internal_errors($prev);

        if (!$loaded || $doc->doctype !== null || !($doc->documentElement instanceof DOMElement)) {
            return '';
        }

        if (strtolower($doc->documentElement->localName) !== 'svg') {
            return '';
        }

        $this->sanitizeNode($doc->documentElement);

        $out = $doc->saveXML($doc->documentElement);
        return is_string($out) ? trim($out) : '';
    }

    private function sanitizeNode(DOMElement $el): void
    {
        $toRemove = [];

        foreach (iterator_to_array($el->attributes ?? []) as $attr) {
            $name = strtolower($attr->nodeName);
            $val = trim(html_entity_decode($attr->nodeValue ?? '', ENT_QUOTES | ENT_HTML5, 'UTF-8'));

            if (!in_array($name, self::ALLOWED_ATTRS, true) || str_starts_with($name, 'on')) {
                $el->removeAttributeNode($attr);
                continue;
            }

            if ($name === 'href' || $name === 'xlink:href') {
                // Only allow local fragment references (#id) inside inline SVG
                if (!str_starts_with($val, '#')) {
                    $el->removeAttributeNode($attr);
                    continue;
                }
            }

            $normalizedVal = preg_replace('/[\x00-\x20\x7f]+/', '', $val) ?? $val;
            if (preg_match('/^(javascript|vbscript|data):/i', $normalizedVal) === 1) {
                $el->removeAttributeNode($attr);
                continue;
            }

            if (preg_match_all('/url\s*\(([^)]*)\)/i', $val, $urlMatches) > 0) {
                $badUrl = false;
                foreach ($urlMatches[1] as $inner) {
                    $target = trim($inner, " \t\r\n'\"");
                    if (!str_starts_with($target, '#')) {
                        $badUrl = true;
                        break;
                    }
                }
                if ($badUrl) {
                    $el->removeAttributeNode($attr);
                }
            }
        }

        foreach (iterator_to_array($el->childNodes) as $child) {
            if ($child instanceof DOMElement) {
                if (!in_array(strtolower($child->localName), self::ALLOWED_TAGS, true)) {
                    $toRemove[] = $child;
                    continue;
                }
                $this->sanitizeNode($child);
            } elseif ($child instanceof DOMNode && $child->nodeType === XML_COMMENT_NODE) {
                $toRemove[] = $child;
            }
        }

        foreach ($toRemove as $bad) {
            $el->removeChild($bad);
        }
    }
}
