<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog\Form;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class FormSelectElement extends AbstractElement
{
    public function name(): string { return 'form-select'; }
    public function label(): string { return 'Select Dropdown'; }
    public function category(): string { return 'form'; }

    public function controls(): array
    {
        return [
            'label' => ['type' => 'text', 'label' => 'Label', 'default' => 'Topic'],
            'field_name' => ['type' => 'text', 'label' => 'Field Name', 'default' => 'topic'],
            'placeholder' => ['type' => 'text', 'label' => 'Placeholder', 'default' => 'Select an option...'],
            'options' => ['type' => 'textarea', 'label' => 'Options (one per line, value|Label)', 'default' => "general|General Inquiry\nsales|Sales\nsupport|Support"],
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
        $rawOpts = isset($node->settings['options']) && is_string($node->settings['options']) ? $node->settings['options'] : '';
        $required = !empty($node->settings['required']);
        $inputId = 'rgmx_f_' . esc_attr($node->id);

        $optsHtml = $placeholder !== '' ? sprintf('<option value="">%s</option>', esc_html($placeholder)) : '';
        foreach (preg_split('/\r\n|\r|\n/', $rawOpts) ?: [] as $line) {
            $trimmed = trim($line);
            if ($trimmed === '') {
                continue;
            }
            $parts = explode('|', $trimmed, 2);
            $val = trim($parts[0]);
            $text = isset($parts[1]) ? trim($parts[1]) : $val;
            $optsHtml .= sprintf('<option value="%s">%s</option>', esc_attr($val), esc_html($text));
        }

        $labelHtml = $label !== ''
            ? sprintf('<label class="rgmx-field-label" for="%s">%s%s</label>', $inputId, esc_html($label), $required ? ' <span class="rgmx-field-req">*</span>' : '')
            : '';

        return sprintf(
            '<div%s>%s<select class="rgmx-field-control" id="%s" name="%s"%s>%s</select></div>',
            $this->renderRootAttrs($node, ['rgmx-field']),
            $labelHtml,
            $inputId,
            esc_attr($name),
            $required ? ' required' : '',
            $optsHtml
        );
    }
}
