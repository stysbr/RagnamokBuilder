<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog\Form;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class FormTextareaElement extends AbstractElement
{
    public function name(): string { return 'form-textarea'; }
    public function label(): string { return 'Textarea'; }
    public function category(): string { return 'form'; }

    public function controls(): array
    {
        return [
            'label' => ['type' => 'text', 'label' => 'Label', 'default' => 'Message'],
            'field_name' => ['type' => 'text', 'label' => 'Field Name', 'default' => 'message'],
            'placeholder' => ['type' => 'text', 'label' => 'Placeholder', 'default' => 'Write your message...'],
            'default_value' => ['type' => 'textarea', 'label' => 'Default Value', 'default' => ''],
            'rows' => ['type' => 'number', 'label' => 'Rows', 'default' => 4],
            'required' => ['type' => 'toggle', 'label' => 'Required', 'default' => false],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $label = isset($node->settings['label']) && is_string($node->settings['label']) ? $node->settings['label'] : '';
        $name = isset($node->settings['field_name']) && is_string($node->settings['field_name']) && trim($node->settings['field_name']) !== ''
            ? sanitize_key($node->settings['field_name'])
            : sanitize_key($node->id);
        $placeholder = isset($node->settings['placeholder']) && is_string($node->settings['placeholder']) ? $node->settings['placeholder'] : '';
        $defaultVal = isset($node->settings['default_value']) && is_scalar($node->settings['default_value']) ? (string) $node->settings['default_value'] : '';
        $rows = isset($node->settings['rows']) && is_numeric($node->settings['rows']) ? max(2, min(20, (int) $node->settings['rows'])) : 4;
        $required = !empty($node->settings['required']);
        $inputId = 'rgmx_f_' . esc_attr($node->id);

        $labelHtml = $label !== ''
            ? sprintf('<label class="rgmx-field-label" for="%s">%s%s</label>', $inputId, esc_html($label), $required ? ' <span class="rgmx-field-req">*</span>' : '')
            : '';

        return sprintf(
            '<div%s>%s<textarea class="rgmx-field-control" id="%s" name="%s" rows="%d" placeholder="%s"%s>%s</textarea></div>',
            $this->renderRootAttrs($node, ['rgmx-field']),
            $labelHtml,
            $inputId,
            esc_attr($name),
            $rows,
            esc_attr($placeholder),
            $required ? ' required' : '',
            esc_textarea($defaultVal)
        );
    }
}
