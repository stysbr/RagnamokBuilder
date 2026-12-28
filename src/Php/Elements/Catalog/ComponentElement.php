<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Components\ComponentPropertyResolver;
use Ragnamox\Components\ComponentRepository;
use Ragnamox\Core\ThemeKernel;
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;
use Ragnamox\Rendering\ElementTreeRenderer;

final class ComponentElement extends AbstractElement
{
    /** @var array<string, bool> */
    private static array $renderingStack = [];

    public static function isRendering(): bool
    {
        return self::$renderingStack !== [];
    }

    public function name(): string { return 'component'; }
    public function label(): string { return 'Component'; }
    public function category(): string { return 'layout'; }
    public function isNestable(): bool { return true; }

    public function controls(): array
    {
        return [
            'component_id' => ['type' => 'text', 'default' => ''],
            'props' => ['type' => 'object', 'default' => []],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $componentId = isset($node->settings['component_id']) && is_string($node->settings['component_id'])
            ? $node->settings['component_id']
            : '';
        if ($componentId === '' || isset(self::$renderingStack[$componentId])) {
            return '';
        }

        $container = ThemeKernel::boot()->container();
        $component = $container->get(ComponentRepository::class)->find($componentId);
        if ($component === null || empty($component['elements']) || !is_array($component['elements'])) {
            return '';
        }

        self::$renderingStack[$componentId] = true;
        try {
            $propValues = isset($node->settings['props']) && is_array($node->settings['props'])
                ? $node->settings['props']
                : [];
            $propDefs = isset($component['properties']) && is_array($component['properties'])
                ? array_values($component['properties'])
                : [];
            $resolver = $container->get(ComponentPropertyResolver::class);
            $resolvedElements = [];

            foreach ($component['elements'] as $el) {
                if (!is_array($el)) {
                    continue;
                }
                $elSettings = isset($el['settings']) && is_array($el['settings']) ? $el['settings'] : [];
                unset($elSettings['_slotHtml'], $elSettings['_renderHtmlId']);
                $elSettings = $resolver->resolve($elSettings, $propValues, $propDefs);
                $origId = isset($el['id']) && is_string($el['id']) ? $el['id'] : '';
                if ($origId !== '' && empty($elSettings['_cssId'])) {
                    $elSettings['_renderHtmlId'] = $origId . '-' . $node->id;
                }
                if (($el['name'] ?? '') === 'slot' && $childrenHtml !== '') {
                    $elSettings['_slotHtml'] = $childrenHtml;
                }
                $el['settings'] = $elSettings;
                $resolvedElements[] = $el;
            }

            $html = $container->get(ElementTreeRenderer::class)->render($resolvedElements);
            return sprintf('<div%s>%s</div>', $this->renderRootAttrs($node, ['rgmx-component']), $html);
        } finally {
            unset(self::$renderingStack[$componentId]);
        }
    }
}
