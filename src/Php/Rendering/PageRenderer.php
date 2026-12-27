<?php
declare(strict_types=1);

namespace Ragnamok\Rendering;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Storage\PageContentRepository;

final class PageRenderer
{
    public function __construct(
        private readonly PageContentRepository $contentRepository,
        private readonly ElementTreeRenderer $treeRenderer,
    ) {
    }

    public function hasBuilderContent(int $postId): bool
    {
        return $this->contentRepository->getElements($postId) !== [];
    }

    public function renderPost(int $postId): string
    {
        $elements = $this->contentRepository->getElements($postId);
        if ($elements === []) {
            return '';
        }

        return $this->treeRenderer->renderForPost($postId, $elements);
    }
}
