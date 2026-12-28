<?php
declare(strict_types=1);

namespace Ragnamox\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Ragnamox\Domain\ElementTreeNormalizer;
use Ragnamox\Domain\ElementTreeValidator;

final class ElementTreeTest extends TestCase
{
    public function testNormalizerLinksParentsAndDropsDanglingChildren(): void
    {
        $normalizer = new ElementTreeNormalizer();
        $result = $normalizer->normalize([
            ['id' => 'rgmx_sec1', 'name' => 'section', 'parent' => '0', 'children' => ['rgmx_missing']],
            ['id' => 'rgmx_hdr1', 'name' => 'heading', 'parent' => 'rgmx_sec1', 'settings' => ['text' => 'Hello']],
        ]);

        self::assertSame(['rgmx_hdr1'], $result[0]['children']);
        self::assertSame('rgmx_sec1', $result[1]['parent']);
    }

    public function testValidatorCatchesUnknownElementAndDuplicateId(): void
    {
        $validator = new ElementTreeValidator();
        $errors = $validator->validate([
            ['id' => 'rgmx_a1', 'name' => 'section', 'parent' => '0'],
            ['id' => 'rgmx_a1', 'name' => 'carousel', 'parent' => '0'],
        ], ['section', 'heading', 'custom-html']);

        self::assertNotEmpty($errors);
    }
}
