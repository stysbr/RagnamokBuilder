<?php
declare(strict_types=1);

namespace Ragnamox\Exporter;

if (!defined('ABSPATH')) {
    exit;
}

use ZipArchive;

final class ThemeZipAssetWriter
{
    /**
     * Write theme metadata, compiled stylesheet, JS assets, and shell templates into the ZIP archive.
     *
     * @param array{name: string, slug: string, author?: string, version?: string} $meta
     */
    public function writeShell(
        ZipArchive $zip,
        string $slug,
        array $meta,
        string $compiledCss,
        string $googleFontsUrl,
        string $preloadTags,
        string $skipLinkHtml,
        string $headerHtml,
        string $footerHtml,
        string $popupsHtml,
        string $timelinesJson,
    ): void {
        $themeHeader = sprintf(
            "/*\nTheme Name: %s\nAuthor: %s\nVersion: %s\nText Domain: %s\n*/\n",
            str_replace('*/', '', $meta['name']),
            str_replace('*/', '', $meta['author'] ?? 'Ragnamox Builder'),
            str_replace('*/', '', $meta['version'] ?? '1.0.0'),
            $slug
        );

        $hasInteractive = false;
        $interactiveSrc = RAGNAMOX_THEME_DIR . '/dist/assets/interactive.js';
        if (is_readable($interactiveSrc)) {
            $interactiveJs = file_get_contents($interactiveSrc);
            if (is_string($interactiveJs) && $interactiveJs !== '') {
                $zip->addFromString($slug . '/assets/js/interactive.js', $interactiveJs);
                $hasInteractive = true;
            }
        }

        $hasGsap = false;
        $gsapSrc = RAGNAMOX_THEME_DIR . '/dist/assets/gsap-runtime.js';
        if ($timelinesJson !== '' && is_readable($gsapSrc)) {
            $gsapJs = file_get_contents($gsapSrc);
            if (is_string($gsapJs) && $gsapJs !== '') {
                $zip->addFromString($slug . '/assets/js/gsap-runtime.js', $gsapJs);
                $this->bundleViteImports($zip, $slug, 'src/Frontend/gsap-runtime.ts');
                $hasGsap = true;
            }
        }

        $zip->addFromString($slug . '/style.css', $themeHeader);
        $zip->addFromString($slug . '/assets/css/theme.css', $compiledCss);
        $zip->addFromString(
            $slug . '/header.php',
            "<?php if (!defined('ABSPATH')) exit; ?><!doctype html><html <?php language_attributes(); ?>><head><meta charset=\"<?php bloginfo('charset'); ?>\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" . $preloadTags . "<?php wp_head(); ?></head><body <?php body_class(); ?>><?php wp_body_open(); ?>" . $skipLinkHtml
            . ($headerHtml !== '' ? "\n<header class=\"rgmx-header\">" . $headerHtml . "</header>" : '')
            . "\n"
        );
        $zip->addFromString(
            $slug . '/footer.php',
            "<?php if (!defined('ABSPATH')) exit; ?>"
            . ($footerHtml !== '' ? "<footer class=\"rgmx-footer\">" . $footerHtml . "</footer>\n" : '')
            . ($popupsHtml !== '' ? $popupsHtml . "\n" : '')
            . "<?php wp_footer(); ?></body></html>\n"
        );

        $enqueueJs = $hasInteractive
            ? "\n  wp_enqueue_script('{$slug}-interactive', get_template_directory_uri() . '/assets/js/interactive.js', [], '1.0.0', true);"
            : '';
        $gsapHook = '';
        if ($hasGsap) {
            $phpJsonLiteral = var_export($timelinesJson, true);
            $enqueueJs .= "\n  wp_enqueue_script('{$slug}-gsap', get_template_directory_uri() . '/assets/js/gsap-runtime.js', [], '1.0.0', true);"
                . "\n  wp_add_inline_script('{$slug}-gsap', 'window.__RGMX_TIMELINES__ = ' . {$phpJsonLiteral} . ';', 'before');";
            $gsapHook = "\nadd_filter('script_loader_tag', static function (string \$tag, string \$handle): string {\n"
                . "  if (\$handle !== '{$slug}-gsap') return \$tag;\n"
                . "  return str_contains(\$tag, 'type=') ? (string) preg_replace('/\\stype=([\"\\'])[^\"\\']*\\1/i', ' type=\"module\"', \$tag, 1) : str_replace('<script ', '<script type=\"module\" ', \$tag);\n"
                . "}, 10, 2);\n";
        }
        $googleFontEnqueue = $googleFontsUrl !== ''
            ? "\n  wp_enqueue_style('{$slug}-google-fonts', " . var_export($googleFontsUrl, true) . ", [], null);"
            : '';
        $zip->addFromString(
            $slug . '/functions.php',
            "<?php\ndeclare(strict_types=1);\nadd_action('after_setup_theme', static function (): void {\n  add_theme_support('title-tag');\n  add_theme_support('post-thumbnails');\n});\nadd_action('wp_enqueue_scripts', static function (): void {"
            . $googleFontEnqueue
            . "\n  wp_enqueue_style('{$slug}-theme', get_template_directory_uri() . '/assets/css/theme.css', [], '1.0.0');"
            . $enqueueJs
            . "\n});\n"
            . $gsapHook
        );
        $zip->addFromString(
            $slug . '/index.php',
            "<?php get_header(); ?>\n<main id=\"main\" class=\"rgmx-main\"><?php while (have_posts()) : the_post(); the_content(); endwhile; ?></main>\n<?php get_footer(); ?>\n"
        );
    }

    /**
     * Copy ES module chunk imports referenced by a Vite entry so relative `./chunks/*.js` imports resolve.
     */
    private function bundleViteImports(ZipArchive $zip, string $slug, string $entryKey): void
    {
        $manifestPath = RAGNAMOX_THEME_DIR . '/dist/.vite/manifest.json';
        if (!is_readable($manifestPath)) {
            return;
        }
        $manifest = json_decode((string) file_get_contents($manifestPath), true);
        if (!is_array($manifest) || !isset($manifest[$entryKey]) || !is_array($manifest[$entryKey])) {
            return;
        }
        $queue = isset($manifest[$entryKey]['imports']) && is_array($manifest[$entryKey]['imports'])
            ? $manifest[$entryKey]['imports']
            : [];
        $seen = [];
        while ($queue !== []) {
            $key = array_shift($queue);
            if (!is_string($key) || isset($seen[$key]) || !isset($manifest[$key]) || !is_array($manifest[$key])) {
                continue;
            }
            $seen[$key] = true;
            $relFile = isset($manifest[$key]['file']) && is_string($manifest[$key]['file']) ? $manifest[$key]['file'] : '';
            if ($relFile !== '' && str_starts_with($relFile, 'assets/')) {
                $srcPath = RAGNAMOX_THEME_DIR . '/dist/' . $relFile;
                if (is_readable($srcPath)) {
                    $chunkBody = file_get_contents($srcPath);
                    if (is_string($chunkBody)) {
                        $zip->addFromString($slug . '/assets/js/' . substr($relFile, strlen('assets/')), $chunkBody);
                    }
                }
            }
            if (isset($manifest[$key]['imports']) && is_array($manifest[$key]['imports'])) {
                foreach ($manifest[$key]['imports'] as $sub) {
                    if (is_string($sub)) {
                        $queue[] = $sub;
                    }
                }
            }
        }
    }
}
