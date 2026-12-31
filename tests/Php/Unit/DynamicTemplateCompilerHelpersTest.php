<?php
declare(strict_types=1);

namespace Ragnamox\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Ragnamox\Exporter\DynamicTagPhpEmitter;
use Ragnamox\Exporter\DynamicTemplatePhpCompiler;
use Ragnamox\Exporter\HtmlAttrContextScanner;

final class DynamicTemplateCompilerHelpersTest extends TestCase
{
    public function testNeutralizePhpEscapesAllOpenTags(): void
    {
        $raw = '<div><?php echo 1; ?><?= 2 ?><? echo 3; ?></div>';
        $safe = DynamicTemplatePhpCompiler::neutralizePhp($raw);

        self::assertStringNotContainsString('<?', $safe);
        self::assertStringContainsString('&lt;?', $safe);
    }

    public function testHtmlAttrContextScannerDetectsUrlAttrAndHtmlContexts(): void
    {
        self::assertSame(
            ['context' => 'html', 'atUrlStart' => false],
            HtmlAttrContextScanner::detect('<p>Hello ')
        );
        self::assertSame(
            ['context' => 'url', 'atUrlStart' => true],
            HtmlAttrContextScanner::detect('<a href="')
        );
        self::assertSame(
            ['context' => 'url', 'atUrlStart' => false],
            HtmlAttrContextScanner::detect('<a href="https://example.com/?q=')
        );
        self::assertSame(
            ['context' => 'attr', 'atUrlStart' => false],
            HtmlAttrContextScanner::detect('<img alt="Photo: ')
        );
    }

    public function testDynamicTagEmitterEscapesByContextAndBlocksPrivateMetaKeys(): void
    {
        $emitter = new DynamicTagPhpEmitter();

        $titleHtml = $emitter->emit('post_title', '', 'html', false);
        self::assertNotNull($titleHtml);
        self::assertStringContainsString('esc_html(', $titleHtml[0]);

        $urlAttr = $emitter->emit('post_url', '', 'url', true);
        self::assertNotNull($urlAttr);
        self::assertSame('<?php echo esc_url((string) get_permalink()); ?>', $urlAttr[0]);
        self::assertTrue($urlAttr[1]);

        $privateMeta = $emitter->emit('post_meta', '_secret_key', 'html', false);
        self::assertSame(['', false], $privateMeta);
    }
}
