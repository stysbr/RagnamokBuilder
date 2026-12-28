<?php
declare(strict_types=1);

namespace Ragnamox\Converters;


if (!defined('ABSPATH')) {
    exit;
}
use DOMDocument;
use DOMElement;
use DOMNode;
use Ragnamox\Domain\IdGenerator;
use Ragnamox\Styling\CssRuleBuilder;
use Ragnamox\Styling\SvgSanitizer;

final class HtmlToRagnamoxConverter
{
    /**
     * Convert raw HTML snippet (plus optional CSS) into Ragnamox elements without restricting markup.
     *
     * @return list<array<string, mixed>>
     */
    public function convert(string $html, string $css = '', string $label = 'Converted Block'): array
    {
        $sectionId = IdGenerator::elementId();
        $codeId = IdGenerator::elementId();

        return [
            [
                'id' => $sectionId,
                'name' => 'section',
                'parent' => '0',
                'children' => [$codeId],
                'label' => $label,
                'settings' => [],
            ],
            [
                'id' => $codeId,
                'name' => $css !== '' ? 'code' : 'custom-html',
                'parent' => $sectionId,
                'children' => [],
                'label' => $label . ' Markup',
                'settings' => $css !== '' ? ['html' => $html, 'css' => $css] : ['html' => $html],
            ],
        ];
    }

    /**
     * Parse common HTML tags into editable Ragnamox element nodes.
     *
     * @return list<array<string, mixed>>
     */
    public function convertToEditableTree(string $html, string $label = 'Imported Section'): array
    {
        if (!class_exists(DOMDocument::class)) {
            return $this->convert($html, '', $label);
        }

        $dom = new DOMDocument();
        $prev = libxml_use_internal_errors(true);
        $dom->loadHTML('<?xml encoding="utf-8" ?><div id="__rgmx_wrap__">' . $html . '</div>', LIBXML_NONET | LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
        libxml_clear_errors();
        libxml_use_internal_errors($prev);

        $wrapper = $dom->getElementById('__rgmx_wrap__');
        if (!$wrapper instanceof DOMElement) {
            return $this->convert($html, '', $label);
        }

        /** @var list<array<string, mixed>> $nodes */
        $nodes = [];
        foreach ($wrapper->childNodes as $child) {
            if ($child instanceof DOMElement) {
                $this->walkDomNode($child, '0', $nodes);
            }
        }

        return $nodes !== [] ? $nodes : $this->convert($html, '', $label);
    }

    /**
     * @param list<array<string, mixed>> $nodes
     */
    private function walkDomNode(DOMElement $el, string $parentId, array &$nodes): ?string
    {
        $tag = strtolower($el->tagName);
        if (in_array($tag, ['script', 'style', 'noscript'], true)) {
            return null;
        }

        $id = IdGenerator::elementId();
        $classes = trim($el->getAttribute('class'));
        $settings = $classes !== '' ? ['_cssClasses' => $classes] : [];
        $inlineStyle = trim($el->getAttribute('style'));
        if ($inlineStyle !== '') {
            $cleanStyle = str_replace('<', '', CssRuleBuilder::stripStyleCloseTags($inlineStyle));
            if ($cleanStyle !== '') {
                $settings['_cssCustom'] = rtrim($cleanStyle, ';') . ';';
            }
        }

        if ($tag === 'svg') {
            $svgMarkup = $el->ownerDocument ? (string) $el->ownerDocument->saveHTML($el) : '';
            $cleanSvg = $svgMarkup !== '' ? (new SvgSanitizer())->sanitize($svgMarkup) : '';
            if ($cleanSvg !== '') {
                $settings['svg'] = $cleanSvg;
                $nodes[] = ['id' => $id, 'name' => 'svg', 'parent' => $parentId, 'children' => [], 'label' => 'SVG', 'settings' => $settings];
                return $id;
            }
            return null;
        }

        if (preg_match('/^h[1-6]$/', $tag)) {
            $settings['tag'] = $tag;
            $settings['text'] = trim($el->textContent);
            $nodes[] = ['id' => $id, 'name' => 'heading', 'parent' => $parentId, 'children' => [], 'label' => strtoupper($tag) . ' Heading', 'settings' => $settings];
            return $id;
        }

        if ($tag === 'p' || $tag === 'span') {
            $inlineTags = ['strong', 'em', 'b', 'i', 'u', 's', 'a', 'span', 'code', 'br', 'small', 'mark', 'sub', 'sup', 'abbr', 'time'];
            $hasBlockChild = false;
            $hasAnyElementChild = false;
            foreach ($el->childNodes as $c) {
                if ($c instanceof DOMElement) {
                    $hasAnyElementChild = true;
                    if (!in_array(strtolower($c->tagName), $inlineTags, true)) {
                        $hasBlockChild = true;
                        break;
                    }
                }
            }
            if (!$hasBlockChild) {
                $text = $hasAnyElementChild ? $this->innerHtml($el) : trim($el->textContent);
                if ($hasAnyElementChild && function_exists('wp_kses_post')) {
                    $text = wp_kses_post($text);
                }
                if (trim(strip_tags($text)) === '' && !str_contains($text, '<br')) {
                    return null;
                }
                $settings['tag'] = $tag;
                $settings['text'] = $text;
                $nodes[] = ['id' => $id, 'name' => 'text', 'parent' => $parentId, 'children' => [], 'label' => 'Text', 'settings' => $settings];
                return $id;
            }
        }

        if ($tag === 'a' || $tag === 'button') {
            $settings['text'] = trim($el->textContent) !== '' ? trim($el->textContent) : 'Button';
            if ($tag === 'a' && $el->getAttribute('href') !== '') {
                $rawHref = trim($el->getAttribute('href'));
                $compactHref = preg_replace('/[\x00-\x20\x7f]+/', '', html_entity_decode($rawHref, ENT_QUOTES | ENT_HTML5, 'UTF-8')) ?? $rawHref;
                if (preg_match('/^(javascript|vbscript|data):/i', $compactHref) !== 1) {
                    $settings['href'] = function_exists('esc_url_raw') ? esc_url_raw($rawHref) : $rawHref;
                }
            }
            $nodes[] = ['id' => $id, 'name' => 'button', 'parent' => $parentId, 'children' => [], 'label' => 'Button', 'settings' => $settings];
            return $id;
        }

        if ($tag === 'img') {
            $rawSrc = trim($el->getAttribute('src'));
            $compactSrc = preg_replace('/[\x00-\x20\x7f]+/', '', html_entity_decode($rawSrc, ENT_QUOTES | ENT_HTML5, 'UTF-8')) ?? $rawSrc;
            if ($rawSrc !== '' && preg_match('/^(javascript|vbscript|data):/i', $compactSrc) !== 1) {
                $settings['src'] = function_exists('esc_url_raw') ? esc_url_raw($rawSrc) : $rawSrc;
            }
            $settings['alt'] = $el->getAttribute('alt');
            $nodes[] = ['id' => $id, 'name' => 'image', 'parent' => $parentId, 'children' => [], 'label' => 'Image', 'settings' => $settings];
            return $id;
        }

        $name = match ($tag) {
            'section', 'header', 'footer', 'main' => 'section',
            default => 'container',
        };
        if ($tag !== 'div' && $tag !== 'section') {
            $settings['tag'] = $tag;
        }

        $index = count($nodes);
        $nodes[] = ['id' => $id, 'name' => $name, 'parent' => $parentId, 'children' => [], 'label' => ucfirst($tag), 'settings' => $settings];
        $childrenIds = [];

        foreach ($el->childNodes as $child) {
            if ($child instanceof DOMElement) {
                $cid = $this->walkDomNode($child, $id, $nodes);
                if ($cid !== null) {
                    $childrenIds[] = $cid;
                }
            } elseif ($child->nodeType === XML_TEXT_NODE) {
                $txt = trim($child->textContent);
                if ($txt !== '') {
                    $tid = IdGenerator::elementId();
                    $nodes[] = ['id' => $tid, 'name' => 'text', 'parent' => $id, 'children' => [], 'label' => 'Text', 'settings' => ['text' => $txt]];
                    $childrenIds[] = $tid;
                }
            }
        }

        $nodes[$index]['children'] = $childrenIds;
        return $id;
    }

    private function innerHtml(DOMElement $el): string
    {
        $doc = $el->ownerDocument;
        if ($doc === null) {
            return trim($el->textContent);
        }
        $html = '';
        foreach ($el->childNodes as $child) {
            $html .= (string) $doc->saveHTML($child);
        }
        return trim($html);
    }
}
