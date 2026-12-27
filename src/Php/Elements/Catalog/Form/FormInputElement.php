<?php
declare(strict_types=1);

namespace Ragnamok\Elements\Catalog\Form;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Domain\ElementNode;
use Ragnamok\Elements\AbstractElement;

final class FormInputElement extends AbstractElement
{
    public function name(): string { return 'form-input'; }
    public function label(): string { return 'Input Field'; }
    public function category(): string { return 'form'; }

    public function controls(): array
    {
        return [
            'label' => ['type' => 'text', 'label' => 'Label', 'default' => 'Full Name'],
            'field_name' => ['type' => 'text', 'label' => 'Field Name', 'default' => 'name'],
            'input_type' => ['type' => 'select', 'label' => 'Type', 'options' => ['text', 'email', 'tel', 'number', 'url', 'password', 'date'], 'default' => 'text'],
            'placeholder' => ['type' => 'text', 'label' => 'Placeholder', 'default' => 'Enter value...'],
            'default_value' => ['type' => 'text', 'label' => 'Default Value', 'default' => ''],
            'required' => ['type' => 'toggle', 'label' => 'Required', 'default' => false],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $label = isset($node->settings['label']) && is_string($node->settings['label']) ? $node->settings['label'] : '';
        $name = isset($node->settings['field_name']) && is_string($node->settings['field_name']) && trim($node->settings['field_name']) !== ''
            ? sanitize_key($node->settings['field_name'])
            : sanitize_key($node->id);
        $allowedTypes = ['text', 'email', 'tel', 'number', 'url', 'password', 'date'];
        $type = isset($node->settings['input_type']) && in_array($node->settings['input_type'], $allowedTypes, true)
            ? (string) $node->settings['input_type']
            : 'text';
        $placeholder = isset($node->settings['placeholder']) && is_string($node->settings['placeholder']) ? $node->settings['placeholder'] : '';
        $defaultVal = isset($node->settings['default_value']) && is_scalar($node->settings['default_value']) ? (string) $node->settings['default_value'] : '';
        $required = !empty($node->settings['required']);
        $inputId = 'rgm_f_' . esc_attr($node->id);

        $labelHtml = $label !== ''
            ? sprintf('<label class="rgm-field-label" for="%s">%s%s</label>', $inputId, esc_html($label), $required ? ' <span class="rgm-field-req">*</span>' : '')
            : '';

        return sprintf(
            '<div%s>%s<input class="rgm-field-control" id="%s" type="%s" name="%s" placeholder="%s" value="%s"%s></div>',
            $this->renderRootAttrs($node, ['rgm-field']),
            $labelHtml,
            $inputId,
            esc_attr($type),
            esc_attr($name),
            esc_attr($placeholder),
            esc_attr($defaultVal),
            $required ? ' required' : ''
        );
    }
}
