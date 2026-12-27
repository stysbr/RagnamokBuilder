<?php
declare(strict_types=1);

namespace Ragnamok\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Ragnamok\Domain\ElementTreeNormalizer;
use Ragnamok\Domain\ElementTreeValidator;

final class ElementTreeTest extends TestCase
{
    public function testNormalizerLinksParentsAndDropsDanglingChildren(): void
    {
        $normalizer = new ElementTreeNormalizer();
        $result = $normalizer->normalize([
            ['id' => 'rgm_sec1', 'name' => 'section', 'parent' => '0', 'children' => ['rgm_missing']],
            ['id' => 'rgm_hdr1', 'name' => 'heading', 'parent' => 'rgm_sec1', 'settings' => ['text' => 'Hello']],
        ]);

        self::assertSame(['rgm_hdr1'], $result[0]['children']);
        self::assertSame('rgm_sec1', $result[1]['parent']);
    }

    public function testValidatorCatchesUnknownElementAndDuplicateId(): void
    {
        $validator = new ElementTreeValidator();
        $errors = $validator->validate([
            ['id' => 'rgm_a1', 'name' => 'section', 'parent' => '0'],
            ['id' => 'rgm_a1', 'name' => 'carousel', 'parent' => '0'],
        ], ['section', 'heading', 'custom-html']);

        self::assertNotEmpty($errors);
    }
}
