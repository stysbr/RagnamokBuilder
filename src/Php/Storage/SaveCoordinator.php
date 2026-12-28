<?php
declare(strict_types=1);

namespace Ragnamox\Storage;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Admin\SettingsRepository;
use Ragnamox\Components\ComponentRepository;
use Ragnamox\Core\CapabilityManager;
use Ragnamox\Core\ThemeKernel;
use Ragnamox\Domain\ElementTreeNormalizer;
use Ragnamox\Domain\ElementTreeValidator;
use Ragnamox\Elements\CodeSignatureGuard;
use Ragnamox\Elements\ElementRegistry;
use Ragnamox\Styling\CssRuleBuilder;
use Ragnamox\Styling\SvgSanitizer;

final class SaveCoordinator
{
    private static bool $allowUnfilteredForMcp = false;

    public function __construct(
        private readonly PageContentRepository $contentRepository,
        private readonly ElementTreeNormalizer $normalizer,
        private readonly ElementTreeValidator $validator,
        private readonly ElementRegistry $elementRegistry,
    ) {
    }

    /**
     * Explicitly declare whether the current request is authenticated via an authorized MCP Bearer token.
     * Bearer-only MCP tokens do NOT silently bypass HTML safety unless `enable_mcp_unfiltered_html` is enabled.
     */
    public static function setMcpBearerContext(bool $active): void
    {
        self::$allowUnfilteredForMcp = $active;
    }

    public static function isMcpBearerContext(): bool
    {
        return self::$allowUnfilteredForMcp;
    }

    /**
     * @param list<array<string, mixed>> $rawElements
     * @return array{saved: bool, elements: list<array<string, mixed>>, errors: list<string>}
     */
    public function savePageElements(int $postId, array $rawElements): array
    {
        $normalized = $this->normalizer->normalize($rawElements);
        $errors = $this->validator->validate($normalized, $this->elementRegistry->names());

        if ($errors !== []) {
            return [
                'saved' => false,
                'elements' => $normalized,
                'errors' => $errors,
            ];
        }

        $this->applyClientModeGuard($postId, $normalized);
        $this->enforceHtmlPermissions($postId, $normalized);
        $this->processCodeSignatures($normalized);
        $saved = $this->contentRepository->saveElements($postId, $normalized);
        do_action('ragnamox_after_save_page_content', $postId, $normalized);

        return [
            'saved' => $saved,
            'elements' => $normalized,
            'errors' => $saved ? [] : ['Failed to persist page content to post meta.'],
        ];
    }

    /**
     * When Client Mode is enabled in Ragnamox Settings, enforce content-only edits server-side.
     *
     * @param list<array<string, mixed>> $elements
     */
    private function applyClientModeGuard(int $postId, array &$elements): void
    {
        if (!class_exists(ThemeKernel::class)) {
            return;
        }
        $container = ThemeKernel::boot()->container();
        $enabled = (bool) $container->get(SettingsRepository::class)->get('client_mode_enabled', false);
        if (!$enabled) {
            return;
        }
        $existing = $this->contentRepository->getElements($postId);
        $components = $container->get(ComponentRepository::class)->getAll();
        $elements = (new ContentOnlyGuard())->apply($existing, $elements, $components);
    }

    /**
     * Normalize, validate, sanitize, and sign elements for reusable component persistence.
     *
     * @param list<array<string, mixed>> $rawElements
     * @param list<array<string, mixed>> $existingElements
     * @return array{ok: bool, elements: list<array<string, mixed>>, errors: list<string>}
     */
    public function prepareComponentElements(array $rawElements, array $existingElements = []): array
    {
        $normalized = $this->normalizer->normalize($rawElements);
        $errors = $this->validator->validate($normalized, $this->elementRegistry->names());
        if ($errors !== []) {
            return [
                'ok' => false,
                'elements' => $normalized,
                'errors' => $errors,
            ];
        }

        $existingById = $this->indexSettingsById($existingElements);
        $this->sanitizeElements($normalized, $existingById);
        $this->processCodeSignatures($normalized);

        return [
            'ok' => true,
            'elements' => $normalized,
            'errors' => [],
        ];
    }

    /**
     * Restrict raw HTML/CSS/JS/PHP/shortcode edits unless the caller explicitly holds `unfiltered_html`.
     * Internal-only fields (`_slotHtml`, `_renderHtmlId`), `svg`, and `rich-text` are always sanitized.
     *
     * @param list<array<string, mixed>> $elements
     */
    private function enforceHtmlPermissions(int $postId, array &$elements): void
    {
        $existingById = $this->indexSettingsById($this->contentRepository->getElements($postId));
        $this->sanitizeElements($elements, $existingById);
    }

    /**
     * @param list<array<string, mixed>> $elements
     * @param array<string, array<string, mixed>> $existingById
     */
    private function sanitizeElements(array &$elements, array $existingById): void
    {
        $canUnfiltered = $this->callerCanUseUnfilteredHtml();
        $svgSanitizer = new SvgSanitizer();

        foreach ($elements as &$el) {
            if (!is_array($el) || !isset($el['settings']) || !is_array($el['settings'])) {
                continue;
            }
            unset($el['settings']['_slotHtml'], $el['settings']['_renderHtmlId']);

            $name = (string) ($el['name'] ?? '');
            $id = (string) ($el['id'] ?? '');
            $prevSettings = $existingById[$id] ?? [];

            if ($name === 'svg') {
                foreach (['svg', 'html'] as $svgKey) {
                    if (isset($el['settings'][$svgKey]) && is_string($el['settings'][$svgKey])) {
                        $el['settings'][$svgKey] = $svgSanitizer->sanitize($el['settings'][$svgKey]);
                    }
                }
            } elseif ($name === 'rich-text') {
                foreach (['content', 'text'] as $rtKey) {
                    if (isset($el['settings'][$rtKey]) && is_string($el['settings'][$rtKey]) && function_exists('wp_kses_post')) {
                        $el['settings'][$rtKey] = wp_kses_post($el['settings'][$rtKey]);
                    }
                }
            }

            if ($canUnfiltered) {
                unset($el['settings']['_shortcodeRestricted']);
                continue;
            }

            $this->stripNestedCustomCssTags($el['settings']);

            if ($name === 'component' && isset($el['settings']['props']) && is_array($el['settings']['props']) && function_exists('wp_kses_post')) {
                $el['settings']['props'] = $this->sanitizeScalarStrings($el['settings']['props']);
            }

            if ($name === 'custom-html' && isset($el['settings']['html']) && is_string($el['settings']['html']) && function_exists('wp_kses_post')) {
                $el['settings']['html'] = wp_kses_post($el['settings']['html']);
            } elseif ($name === 'code') {
                if (isset($el['settings']['html']) && is_string($el['settings']['html']) && function_exists('wp_kses_post')) {
                    $el['settings']['html'] = wp_kses_post($el['settings']['html']);
                }
                foreach (['css', 'js', 'php', 'execute_php', 'php_signature'] as $lockedKey) {
                    if (array_key_exists($lockedKey, $prevSettings)) {
                        $el['settings'][$lockedKey] = $prevSettings[$lockedKey];
                    } else {
                        unset($el['settings'][$lockedKey]);
                    }
                }
            } elseif ($name === 'shortcode') {
                if (array_key_exists('shortcode', $prevSettings) && empty($prevSettings['_shortcodeRestricted'])) {
                    $el['settings']['shortcode'] = $prevSettings['shortcode'];
                    unset($el['settings']['_shortcodeRestricted']);
                } else {
                    $el['settings']['shortcode'] = '';
                    $el['settings']['_shortcodeRestricted'] = true;
                }
            }
        }
        unset($el);
    }

    /**
     * @param array<string, mixed> $settings
     */
    private function stripNestedCustomCssTags(array &$settings): void
    {
        if (isset($settings['_cssCustom']) && is_string($settings['_cssCustom'])) {
            $cleanCss = CssRuleBuilder::stripStyleCloseTags($settings['_cssCustom']);
            $settings['_cssCustom'] = str_replace('<', '', $cleanCss);
        }
        foreach (['_pseudo', '_breakpoints'] as $bucketKey) {
            if (!isset($settings[$bucketKey]) || !is_array($settings[$bucketKey])) {
                continue;
            }
            foreach ($settings[$bucketKey] as &$nested) {
                if (is_array($nested)) {
                    $this->stripNestedCustomCssTags($nested);
                }
            }
            unset($nested);
        }
    }

    /**
     * @param array<mixed> $values
     * @return array<mixed>
     */
    private function sanitizeScalarStrings(array $values): array
    {
        foreach ($values as $k => $v) {
            if (is_string($v)) {
                $values[$k] = wp_kses_post($v);
            } elseif (is_array($v)) {
                $values[$k] = $this->sanitizeScalarStrings($v);
            }
        }
        return $values;
    }

    private function callerCanUseUnfilteredHtml(): bool
    {
        if (function_exists('is_user_logged_in') && is_user_logged_in() && function_exists('current_user_can')) {
            return current_user_can('unfiltered_html');
        }

        if (self::$allowUnfilteredForMcp && class_exists(ThemeKernel::class)) {
            $settings = ThemeKernel::boot()->container()->get(SettingsRepository::class);
            return (bool) $settings->get('enable_mcp_unfiltered_html', false);
        }

        return false;
    }

    /**
     * @param list<array<string, mixed>> $elements
     * @return array<string, array<string, mixed>>
     */
    private function indexSettingsById(array $elements): array
    {
        $byId = [];
        foreach ($elements as $prev) {
            if (is_array($prev) && isset($prev['id']) && is_string($prev['id'])) {
                $byId[$prev['id']] = isset($prev['settings']) && is_array($prev['settings']) ? $prev['settings'] : [];
            }
        }
        return $byId;
    }

    /**
     * Sign or strip PHP signatures on any `code` elements inside a flat element list.
     *
     * @param list<array<string, mixed>> $elements
     */
    public function processCodeSignatures(array &$elements): void
    {
        if (!class_exists(ThemeKernel::class)) {
            return;
        }
        $container = ThemeKernel::boot()->container();
        $canSign = CapabilityManager::currentUserCan(CapabilityManager::CAP_MANAGE_SETTINGS)
            && CapabilityManager::currentUserCan(CapabilityManager::CAP_EXECUTE_CODE)
            && (bool) $container->get(SettingsRepository::class)->get('enable_dynamic_php', false);
        $guard = $container->get(CodeSignatureGuard::class);

        foreach ($elements as &$el) {
            if (!is_array($el) || ($el['name'] ?? '') !== 'code') {
                continue;
            }
            if (!isset($el['settings']) || !is_array($el['settings'])) {
                continue;
            }
            $php = isset($el['settings']['php']) && is_string($el['settings']['php'])
                ? trim($el['settings']['php'])
                : '';
            if ($php === '') {
                unset($el['settings']['php_signature']);
                continue;
            }
            if ($canSign) {
                $el['settings']['php_signature'] = $guard->sign($php);
            } else {
                $existingSig = isset($el['settings']['php_signature']) && is_string($el['settings']['php_signature'])
                    ? $el['settings']['php_signature']
                    : '';
                if (!$guard->verify($php, $existingSig)) {
                    unset($el['settings']['php_signature']);
                }
            }
        }
        unset($el);
    }
}
