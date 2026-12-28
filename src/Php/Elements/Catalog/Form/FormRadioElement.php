<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog\Form;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class FormRadioElement extends AbstractElement
{
    public function name(): string { return 'form-radio'; }
    public function label(): string { return 'Radio Group'; }
    public function category(): string { return 'form'; }

    public function controls(): array
    {
        return [
            'label' => ['type' => 'text', 'label' => 'Label', 'default' => 'Choose Plan'],
            'field_name' => ['type' => 'text', 'label' => 'Field Name', 'default' => 'plan'],
            'options' => ['type' => 'textarea', 'label' => 'Options (one per line, value|Label)', 'default' => "starter|Starter\npro|Pro\nteam|Team"],
            'required' => ['type' => 'toggle', 'label' => 'Required', 'default' => false],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $label = isset($node->settings['label']) && is_string($node->settings['label']) ? $node->settings['label'] : '';
        $name = isset($node->settings['field_name']) && is_string($node->settings['field_name']) && trim($node->settings['field_name']) !== ''
            ? sanitize_key($node->settings['field_name'])
            : sanitize_key($node->id);
        $rawOpts = isset($node->settings['options']) && is_string($node->settings['options']) ? $node->settings['options'] : '';
        $required = !empty($node->settings['required']);

        $groupHtml = $label !== ''
            ? sprintf('<div class="rgmx-field-label">%s%s</div>', esc_html($label), $required ? ' <span class="rgmx-field-req">*</span>' : '')
            : '';
        $itemsHtml = '';
        $first = true;
        foreach (preg_split('/\r\n|\r|\n/', $rawOpts) ?: [] as $line) {
            $trimmed = trim($line);
            if ($trimmed === '') {
                continue;
            }
            $parts = explode('|', $trimmed, 2);
            $val = trim($parts[0]);
            $text = isset($parts[1]) ? trim($parts[1]) : $val;
            $itemsHtml .= sprintf(
                '<label class="rgmx-field-check"><input type="radio" name="%s" value="%s"%s><span>%s</span></label>',
                esc_attr($name),
                esc_attr($val),
                ($required && $first) ? ' required' : '',
                esc_html($text)
            );
            $first = false;
        }

        return sprintf(
            '<div%s>%s<div class="rgmx-field-radio-list">%s</div></div>',
            $this->renderRootAttrs($node, ['rgmx-field']),
            $groupHtml,
            $itemsHtml
        );
    }
}
