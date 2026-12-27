<?php
declare(strict_types=1);

namespace Ragnamok\Abilities;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Domain\ElementTreeValidator;
use Ragnamok\Domain\IdGenerator;
use Ragnamok\Elements\ElementRegistry;
use Ragnamok\Storage\PageContentRepository;
use Ragnamok\Storage\SaveCoordinator;

final class PageAbilities
{
    public function __construct(
        private readonly PageContentRepository $contentRepository,
        private readonly SaveCoordinator $saveCoordinator,
        private readonly ElementTreeValidator $validator,
        private readonly ElementRegistry $elementRegistry,
    ) {
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function listPages(string $postType = 'page', int $limit = 50): array
    {
        $posts = get_posts([
            'post_type' => sanitize_key($postType),
            'post_status' => ['publish', 'draft', 'private'],
            'posts_per_page' => max(1, min(100, $limit)),
            'orderby' => 'modified',
            'order' => 'DESC',
        ]);

        $items = [];
        foreach ($posts as $post) {
            $elements = $this->contentRepository->getElements((int) $post->ID);
            $items[] = [
                'id' => (int) $post->ID,
                'title' => $post->post_title,
                'slug' => $post->post_name,
                'status' => $post->post_status,
                'element_count' => count($elements),
                'permalink' => get_permalink($post->ID),
            ];
        }

        return $items;
    }

    /**
     * @return array<string, mixed>
     */
    public function getPageTree(int $postId): array
    {
        $post = get_post($postId);
        if ($post === null) {
            return ['error' => sprintf('Post %d not found.', $postId)];
        }

        return [
            'post_id' => $postId,
            'title' => $post->post_title,
            'status' => $post->post_status,
            'elements' => $this->contentRepository->getElements($postId),
        ];
    }

    /**
     * @param list<array<string, mixed>> $newElements
     * @return array<string, mixed>
     */
    public function insertElements(int $postId, array $newElements, string $parentId = '0'): array
    {
        $existing = $this->contentRepository->getElements($postId);
        $prepared = [];

        foreach ($newElements as $el) {
            if (!is_array($el)) {
                continue;
            }
            $el['id'] = isset($el['id']) && is_string($el['id']) && IdGenerator::isValid($el['id'])
                ? $el['id']
                : IdGenerator::elementId();
            if (!isset($el['parent']) || !is_string($el['parent']) || $el['parent'] === '') {
                $el['parent'] = $parentId;
            }
            $prepared[] = $el;
        }

        return $this->saveCoordinator->savePageElements($postId, array_merge($existing, $prepared));
    }

    /**
     * Fetch a single element by ID (token-saving alternative to full page tree).
     *
     * @return array<string, mixed>
     */
    public function getElement(int $postId, string $elementId): array
    {
        $elements = $this->contentRepository->getElements($postId);
        foreach ($elements as $el) {
            if (($el['id'] ?? '') === $elementId) {
                return ['post_id' => $postId, 'element' => $el];
            }
        }
        return ['error' => sprintf('Element "%s" not found on post %d.', $elementId, $postId)];
    }

    /**
     * @param array<string, mixed> $patch
     * @return array<string, mixed>
     */
    public function updateElement(int $postId, string $elementId, array $patch): array
    {
        $elements = $this->contentRepository->getElements($postId);
        $found = false;

        foreach ($elements as $index => $el) {
            if (($el['id'] ?? '') !== $elementId) {
                continue;
            }
            $found = true;
            if (isset($patch['label']) && is_string($patch['label'])) {
                $elements[$index]['label'] = $patch['label'];
            }
            if (isset($patch['settings']) && is_array($patch['settings'])) {
                $current = isset($el['settings']) && is_array($el['settings']) ? $el['settings'] : [];
                $elements[$index]['settings'] = $this->deepMerge($current, $patch['settings']);
            }
            break;
        }

        if (!$found) {
            return ['saved' => false, 'errors' => [sprintf('Element "%s" not found on post %d.', $elementId, $postId)]];
        }

        return $this->saveCoordinator->savePageElements($postId, $elements);
    }

    /**
     * @param array<string, mixed> $base
     * @param array<string, mixed> $patch
     * @return array<string, mixed>
     */
    private function deepMerge(array $base, array $patch): array
    {
        foreach ($patch as $key => $value) {
            if (is_array($value) && isset($base[$key]) && is_array($base[$key]) && !array_is_list($value)) {
                $base[$key] = $this->deepMerge($base[$key], $value);
            } else {
                $base[$key] = $value;
            }
        }
        return $base;
    }

    /**
     * @return array<string, mixed>
     */
    public function deleteElement(int $postId, string $elementId): array
    {
        $elements = $this->contentRepository->getElements($postId);
        $toRemove = $this->collectSubtreeIds($elements, $elementId);
        if ($toRemove === []) {
            return ['saved' => false, 'errors' => [sprintf('Element "%s" not found.', $elementId)]];
        }

        $remaining = array_values(array_filter(
            $elements,
            static fn(array $el): bool => !in_array((string) ($el['id'] ?? ''), $toRemove, true)
        ));

        return $this->saveCoordinator->savePageElements($postId, $remaining);
    }

    /**
     * @return array<string, mixed>
     */
    public function moveElement(int $postId, string $elementId, string $newParentId, int $position = -1): array
    {
        $elements = $this->contentRepository->getElements($postId);
        $targetIndex = null;

        foreach ($elements as $idx => $el) {
            if (($el['id'] ?? '') === $elementId) {
                $targetIndex = $idx;
                break;
            }
        }

        if ($targetIndex === null) {
            return ['saved' => false, 'errors' => [sprintf('Element "%s" not found.', $elementId)]];
        }

        $subtree = $this->collectSubtreeIds($elements, $elementId);
        if ($newParentId !== '0' && in_array($newParentId, $subtree, true)) {
            return ['saved' => false, 'errors' => ['Cannot move an element inside itself or its descendant.']];
        }

        foreach ($elements as $idx => $el) {
            if (isset($el['children']) && is_array($el['children'])) {
                $elements[$idx]['children'] = array_values(array_filter(
                    $el['children'],
                    static fn(mixed $cid): bool => $cid !== $elementId
                ));
            }
        }

        $elements[$targetIndex]['parent'] = $newParentId;
        if ($newParentId === '0') {
            $moved = $elements[$targetIndex];
            array_splice($elements, $targetIndex, 1);
            if ($position >= 0) {
                $rootIndices = [];
                foreach ($elements as $idx => $el) {
                    if (($el['parent'] ?? '0') === '0') {
                        $rootIndices[] = $idx;
                    }
                }
                if ($position < count($rootIndices)) {
                    array_splice($elements, $rootIndices[$position], 0, [$moved]);
                } else {
                    $elements[] = $moved;
                }
            } else {
                $elements[] = $moved;
            }
        } else {
            foreach ($elements as $idx => $el) {
                if (($el['id'] ?? '') !== $newParentId) {
                    continue;
                }
                $children = isset($el['children']) && is_array($el['children']) ? $el['children'] : [];
                if ($position >= 0 && $position < count($children)) {
                    array_splice($children, $position, 0, [$elementId]);
                } else {
                    $children[] = $elementId;
                }
                $elements[$idx]['children'] = array_values($children);
                break;
            }
        }

        return $this->saveCoordinator->savePageElements($postId, $elements);
    }

    /**
     * @param list<array<string, mixed>> $elements
     * @return array{valid: bool, errors: list<string>}
     */
    public function validateTree(array $elements): array
    {
        $errors = $this->validator->validate($elements, $this->elementRegistry->names());
        return ['valid' => $errors === [], 'errors' => $errors];
    }

    /**
     * @param list<array<string, mixed>> $elements
     * @return list<string>
     */
    private function collectSubtreeIds(array $elements, string $rootId): array
    {
        $exists = false;
        $childrenByParent = [];
        foreach ($elements as $el) {
            $id = (string) ($el['id'] ?? '');
            $parent = (string) ($el['parent'] ?? '0');
            if ($id === $rootId) {
                $exists = true;
            }
            $childrenByParent[$parent][] = $id;
        }

        if (!$exists) {
            return [];
        }

        $result = [];
        $queue = [$rootId];
        while ($queue !== []) {
            $current = array_shift($queue);
            if ($current === null || in_array($current, $result, true)) {
                continue;
            }
            $result[] = $current;
            foreach ($childrenByParent[$current] ?? [] as $childId) {
                $queue[] = $childId;
            }
        }

        return $result;
    }
}
