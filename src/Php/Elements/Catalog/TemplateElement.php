<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Core\ThemeKernel;
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;
use Ragnamox\Rendering\PageRenderer;

final class TemplateElement extends AbstractElement
{
    /** @var array<int, bool> */
    private static array $renderingStack = [];

    public function name(): string { return 'template'; }
    public function label(): string { return 'Template'; }
    public function category(): string { return 'code'; }

    public function controls(): array
    {
        return ['template_id' => ['type' => 'number', 'default' => 0]];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $templateId = isset($node->settings['template_id']) ? absint($node->settings['template_id']) : 0;
        if ($templateId <= 0 || isset(self::$renderingStack[$templateId])) {
            return '';
        }

        self::$renderingStack[$templateId] = true;
        try {
            $html = ThemeKernel::boot()->container()->get(PageRenderer::class)->renderPost($templateId);
            return sprintf('<div%s>%s</div>', $this->renderRootAttrs($node, ['rgmx-template']), $html);
        } finally {
            unset(self::$renderingStack[$templateId]);
        }
    }
}
