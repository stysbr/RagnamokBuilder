<?php
declare(strict_types=1);

namespace Ragnamox\Seo;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Admin\SettingsRepository;
use Ragnamox\DynamicData\DynamicDataParser;
use Ragnamox\Storage\PageSettingsRepository;

final class SeoHeadRenderer
{
    public function __construct(
        private readonly SettingsRepository $settingsRepository,
        private readonly PageSettingsRepository $pageSettingsRepository,
        private readonly DynamicDataParser $dynamicDataParser,
    ) {
    }

    public function register(): void
    {
        add_filter('pre_get_document_title', [$this, 'filterDocumentTitle'], 20);
        add_filter('body_class', [$this, 'filterBodyClasses'], 20);
        add_action('wp_head', [$this, 'renderHeadMeta'], 2);
    }

    public static function hasDedicatedSeoPlugin(): bool
    {
        return defined('RANK_MATH_VERSION')
            || defined('WPSEO_VERSION')
            || defined('SEOPRESS_VERSION');
    }

    public function filterDocumentTitle(string $title): string
    {
        if (is_admin() || !$this->shouldOutputSeo()) {
            return $title;
        }
        $postId = $this->currentSingularId();
        if ($postId <= 0) {
            return $title;
        }
        $ps = $this->pageSettingsRepository->get($postId);
        $docTitle = isset($ps['document_title']) && is_string($ps['document_title']) ? trim($ps['document_title']) : '';
        if ($docTitle === '') {
            return $title;
        }
        return trim($this->dynamicDataParser->parsePlain($docTitle, $postId));
    }

    /**
     * @param list<string> $classes
     * @return list<string>
     */
    public function filterBodyClasses(array $classes): array
    {
        if (is_admin()) {
            return $classes;
        }
        $postId = $this->currentSingularId();
        if ($postId <= 0) {
            return $classes;
        }
        $ps = $this->pageSettingsRepository->get($postId);
        $extra = isset($ps['body_classes']) && is_string($ps['body_classes']) ? trim($ps['body_classes']) : '';
        if ($extra === '') {
            return $classes;
        }
        foreach (preg_split('/\s+/', $extra) ?: [] as $cls) {
            $safe = sanitize_html_class($cls);
            if ($safe !== '' && !in_array($safe, $classes, true)) {
                $classes[] = $safe;
            }
        }
        return $classes;
    }

    public function renderHeadMeta(): void
    {
        if (is_admin()) {
            return;
        }
        $postId = $this->currentSingularId();
        if ($postId <= 0) {
            return;
        }
        $ps = $this->pageSettingsRepository->get($postId);

        if ($this->shouldOutputSeo()) {
            $this->renderSeoTags($postId, $ps);
        }

        if ($this->shouldOutputOpenGraph()) {
            $this->renderOpenGraphTags($postId, $ps);
        }

        if (!empty($ps['schema_json_ld']) && is_string($ps['schema_json_ld'])) {
            $rawJson = trim($ps['schema_json_ld']);
            $decoded = json_decode($rawJson, true);
            if (is_array($decoded) && $decoded !== [] && json_last_error() === JSON_ERROR_NONE) {
                $encoded = wp_json_encode($decoded, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG);
                if (is_string($encoded)) {
                    echo '<script type="application/ld+json">' . $encoded . "</script>\n";
                }
            }
        }

        if (!empty($ps['page_head_code']) && is_string($ps['page_head_code'])) {
            echo $ps['page_head_code'] . "\n";
        }
    }

    /**
     * @param array<string, mixed> $ps
     */
    private function renderSeoTags(int $postId, array $ps): void
    {
        $desc = isset($ps['meta_description']) && is_string($ps['meta_description']) ? trim($ps['meta_description']) : '';
        if ($desc !== '') {
            $parsed = $this->collapsePlain($this->dynamicDataParser->parsePlain($desc, $postId));
            if ($parsed !== '') {
                echo '<meta name="description" content="' . esc_attr($parsed) . "\" />\n";
            }
        }

        $keywords = isset($ps['meta_keywords']) && is_string($ps['meta_keywords']) ? trim($ps['meta_keywords']) : '';
        if ($keywords !== '') {
            echo '<meta name="keywords" content="' . esc_attr($keywords) . "\" />\n";
        }

        $allowedRobots = ['noindex', 'nofollow', 'noarchive', 'nosnippet', 'noimageindex', 'notranslate'];
        $robots = isset($ps['meta_robots']) && is_array($ps['meta_robots']) ? $ps['meta_robots'] : [];
        $validRobots = array_values(array_intersect(array_map('strval', $robots), $allowedRobots));
        if ($validRobots !== []) {
            echo '<meta name="robots" content="' . esc_attr(implode(', ', $validRobots)) . "\" />\n";
        }

        $canonical = isset($ps['canonical_url']) && is_string($ps['canonical_url']) ? trim($ps['canonical_url']) : '';
        if ($canonical !== '') {
            $safeUrl = esc_url($canonical);
            if ($safeUrl !== '') {
                remove_action('wp_head', 'rel_canonical');
                echo '<link rel="canonical" href="' . $safeUrl . "\" />\n";
            }
        }
    }

    /**
     * @param array<string, mixed> $ps
     */
    private function renderOpenGraphTags(int $postId, array $ps): void
    {
        $ogTitleRaw = isset($ps['og_title']) && is_string($ps['og_title']) ? trim($ps['og_title']) : '';
        $ogTitle = $ogTitleRaw !== ''
            ? $this->collapsePlain($this->dynamicDataParser->parsePlain($ogTitleRaw, $postId))
            : $this->collapsePlain((string) get_the_title($postId));

        $ogDescRaw = isset($ps['og_description']) && is_string($ps['og_description']) ? trim($ps['og_description']) : '';
        $ogDesc = '';
        if ($ogDescRaw !== '') {
            $ogDesc = $this->collapsePlain($this->dynamicDataParser->parsePlain($ogDescRaw, $postId));
        } elseif (isset($ps['meta_description']) && is_string($ps['meta_description']) && trim($ps['meta_description']) !== '') {
            $ogDesc = $this->collapsePlain($this->dynamicDataParser->parsePlain(trim($ps['meta_description']), $postId));
        } elseif (function_exists('has_excerpt') && has_excerpt($postId)) {
            $ogDesc = $this->collapsePlain((string) get_the_excerpt($postId));
        } elseif (function_exists('get_post_field')) {
            $rawContent = (string) get_post_field('post_content', $postId);
            if (trim($rawContent) !== '') {
                $clean = function_exists('excerpt_remove_blocks') ? excerpt_remove_blocks($rawContent) : $rawContent;
                $ogDesc = $this->collapsePlain(wp_trim_words(wp_strip_all_tags(strip_shortcodes($clean)), 30));
            }
        }

        $ogImage = isset($ps['og_image']) && is_string($ps['og_image']) ? trim($ps['og_image']) : '';
        if ($ogImage === '' && function_exists('get_the_post_thumbnail_url')) {
            $thumb = get_the_post_thumbnail_url($postId, 'large');
            $ogImage = is_string($thumb) ? $thumb : '';
        }

        $url = (string) get_permalink($postId);
        $siteName = (string) get_bloginfo('name');
        $ogType = get_post_type($postId) === 'post' ? 'article' : 'website';

        echo '<meta property="og:type" content="' . esc_attr($ogType) . "\" />\n";
        echo '<meta property="og:site_name" content="' . esc_attr($siteName) . "\" />\n";
        if ($url !== '') {
            echo '<meta property="og:url" content="' . esc_url($url) . "\" />\n";
        }
        if ($ogTitle !== '') {
            echo '<meta property="og:title" content="' . esc_attr($ogTitle) . "\" />\n";
        }
        if ($ogDesc !== '') {
            echo '<meta property="og:description" content="' . esc_attr($ogDesc) . "\" />\n";
        }
        if ($ogImage !== '') {
            echo '<meta property="og:image" content="' . esc_url($ogImage) . "\" />\n";
        }

        $card = $ogImage !== '' ? 'summary_large_image' : 'summary';
        echo '<meta name="twitter:card" content="' . esc_attr($card) . "\" />\n";
        if ($ogTitle !== '') {
            echo '<meta name="twitter:title" content="' . esc_attr($ogTitle) . "\" />\n";
        }
        if ($ogDesc !== '') {
            echo '<meta name="twitter:description" content="' . esc_attr($ogDesc) . "\" />\n";
        }
        if ($ogImage !== '') {
            echo '<meta name="twitter:image" content="' . esc_url($ogImage) . "\" />\n";
        }
    }

    private function shouldOutputSeo(): bool
    {
        return (bool) $this->settingsRepository->get('enable_seo_meta', true) && !self::hasDedicatedSeoPlugin();
    }

    private function shouldOutputOpenGraph(): bool
    {
        return (bool) $this->settingsRepository->get('enable_open_graph', true) && !self::hasDedicatedSeoPlugin();
    }

    private function collapsePlain(string $value): string
    {
        $stripped = function_exists('wp_strip_all_tags') ? wp_strip_all_tags($value) : strip_tags($value);
        $decoded = html_entity_decode($stripped, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        return trim(preg_replace('/\s+/u', ' ', $decoded) ?? $decoded);
    }

    private function currentSingularId(): int
    {
        if (function_exists('is_singular') && is_singular()) {
            return (int) get_queried_object_id();
        }
        if (function_exists('is_home') && is_home() && function_exists('is_front_page') && !is_front_page()) {
            return (int) get_queried_object_id();
        }
        return 0;
    }
}
