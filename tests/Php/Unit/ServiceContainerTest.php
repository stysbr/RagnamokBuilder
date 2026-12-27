<?php
declare(strict_types=1);

namespace Ragnamok\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Ragnamok\Core\ServiceContainer;
use RuntimeException;
use stdClass;

final class ServiceContainerTest extends TestCase
{
    public function testRegistersAndMemoizesService(): void
    {
        $container = new ServiceContainer();
        $container->set(stdClass::class, static fn(): stdClass => new stdClass());

        self::assertTrue($container->has(stdClass::class));
        $first = $container->get(stdClass::class);
        $second = $container->get(stdClass::class);
        self::assertSame($first, $second);
    }

    public function testThrowsWhenServiceMissing(): void
    {
        $container = new ServiceContainer();
        $this->expectException(RuntimeException::class);
        $container->get(stdClass::class);
    }
}
