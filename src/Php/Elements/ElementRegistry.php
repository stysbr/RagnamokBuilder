<?php
declare(strict_types=1);

namespace Ragnamox\Elements;


if (!defined('ABSPATH')) {
    exit;
}
final class ElementRegistry
{
    /** @var array<string, AbstractElement> */
    private array $elements = [];

    public function register(AbstractElement $element): void
    {
        $this->elements[$element->name()] = $element;
    }

    public function get(string $name): ?AbstractElement
    {
        return $this->elements[$name] ?? null;
    }

    public function has(string $name): bool
    {
        return isset($this->elements[$name]);
    }

    /**
     * @return list<string>
     */
    public function names(): array
    {
        return array_keys($this->elements);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function schemas(): array
    {
        $result = [];
        foreach ($this->elements as $element) {
            $result[] = $element->schema();
        }

        return $result;
    }
}
