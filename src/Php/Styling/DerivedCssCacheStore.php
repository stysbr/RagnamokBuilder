<?php
declare(strict_types=1);

namespace Ragnamox\Styling;


if (!defined('ABSPATH')) {
    exit;
}
final class DerivedCssCacheStore
{
    private const SUBDIR = 'ragnamox/css';

    public function __construct(
        private readonly ResponsiveCssCompiler $compiler,
    ) {
    }

    /**
     * Write compiled CSS file for a given post ID and return its URL (empty string on failure).
     *
     * @param list<array<string, mixed>> $elements
     */
    public function writeForPost(int $postId, array $elements, bool $useCascadeLayers = true): string
    {
        $safeId = absint($postId);
        if ($safeId <= 0) {
            return '';
        }

        $upload = wp_upload_dir();
        $dir = trailingslashit($upload['basedir']) . self::SUBDIR;
        if (!wp_mkdir_p($dir) || !is_writable($dir)) {
            return '';
        }

        $css = $this->compiler->compilePage($elements, $useCascadeLayers);
        $fileName = sprintf('post-%d.css', $safeId);
        $path = trailingslashit($dir) . $fileName;

        if (is_file($path) && !is_writable($path)) {
            return '';
        }

        if (@file_put_contents($path, $css, LOCK_EX) === false) {
            return '';
        }

        return trailingslashit($upload['baseurl']) . self::SUBDIR . '/' . $fileName;
    }

    public function getCachedPath(int $postId): string
    {
        $safeId = absint($postId);
        if ($safeId <= 0) {
            return '';
        }

        $upload = wp_upload_dir();
        return trailingslashit($upload['basedir']) . self::SUBDIR . sprintf('/post-%d.css', $safeId);
    }

    public function getCachedUrl(int $postId): string
    {
        $path = $this->getCachedPath($postId);
        if ($path === '' || !is_file($path)) {
            return '';
        }

        $upload = wp_upload_dir();
        return trailingslashit($upload['baseurl']) . self::SUBDIR . sprintf('/post-%d.css', absint($postId));
    }

    public function deleteForPost(int $postId): void
    {
        $path = $this->getCachedPath($postId);
        if ($path !== '' && is_file($path)) {
            @unlink($path);
        }
    }

    public function invalidateAll(): void
    {
        $upload = wp_upload_dir();
        $dir = trailingslashit($upload['basedir']) . self::SUBDIR;
        if (!is_dir($dir)) {
            return;
        }
        $files = glob($dir . '/post-*.css');
        if (!is_array($files)) {
            return;
        }
        foreach ($files as $file) {
            if (is_file($file)) {
                @unlink($file);
            }
        }
    }
}
