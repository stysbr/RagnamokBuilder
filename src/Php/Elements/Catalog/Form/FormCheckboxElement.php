<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog\Form;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class FormCheckboxElement extends AbstractElement
{
    public function name(): string { return 'form-checkbox'; }
    public function label(): string { return 'Checkbox'; }
    public function category(): string { return 'form'; }

    public function controls(): array
    {
        return [
            'label' => ['type' => 'text', 'label' => 'Label', 'default' => 'I agree to the terms and conditions'],
            'field_name' => ['type' => 'text', 'label' => 'Field Name', 'default' => 'agree'],
            'default_checked' => ['type' => 'toggle', 'label' => 'Checked by Default', 'default' => false],
            'required' => ['type' => 'toggle', 'label' => 'Required', 'default' => false],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $label = isset($node->settings['label']) && is_string($node->settings['label']) ? $node->settings['label'] : 'Checkbox';
        $name = isset($node->settings['field_name']) && is_string($node->settings['field_name']) && trim($node->settings['field_name']) !== ''
            ? sanitize_key($node->settings['field_name'])
            : sanitize_key($node->id);
        $checked = !empty($node->settings['default_checked']);
        $required = !empty($node->settings['required']);

        return sprintf(
            '<div%s><label class="rgmx-field-check"><input type="checkbox" name="%s" value="yes"%s%s><span>%s%s</span></label></div>',
            $this->renderRootAttrs($node, ['rgmx-field']),
            esc_attr($name),
            $checked ? ' checked' : '',
            $required ? ' required' : '',
            esc_html($label),
            $required ? ' <span class="rgmx-field-req">*</span>' : ''
        );
    }
}
