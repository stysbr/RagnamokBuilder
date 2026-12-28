<?php
declare(strict_types=1);

namespace Ragnamox\Domain;


if (!defined('ABSPATH')) {
    exit;
}
final readonly class ElementNode
{
    /**
     * @param list<string> $children
     * @param array<string, mixed> $settings
     */
    public function __construct(
        public string $id,
        public string $name,
        public string $parent,
        public array $children,
        public string $label,
        public array $settings,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'parent' => $this->parent,
            'children' => $this->children,
            'label' => $this->label,
            'settings' => $this->settings,
        ];
    }

    /**
     * @param array<string, mixed> $data
     */
    public static function fromArray(array $data): self
    {
        $children = [];
        if (isset($data['children']) && is_array($data['children'])) {
            foreach ($data['children'] as $childId) {
                if (is_string($childId) && $childId !== '') {
                    $children[] = $childId;
                }
            }
        }

        return new self(
            id: isset($data['id']) && is_string($data['id']) ? $data['id'] : '',
            name: isset($data['name']) && is_string($data['name']) ? $data['name'] : '',
            parent: isset($data['parent']) && is_string($data['parent']) ? $data['parent'] : '0',
            children: $children,
            label: isset($data['label']) && is_string($data['label']) ? $data['label'] : '',
            settings: isset($data['settings']) && is_array($data['settings']) ? $data['settings'] : [],
        );
    }
}
