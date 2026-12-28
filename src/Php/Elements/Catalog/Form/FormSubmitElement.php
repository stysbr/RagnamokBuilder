<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog\Form;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;

final class FormSubmitElement extends AbstractElement
{
    public function name(): string { return 'form-submit'; }
    public function label(): string { return 'Submit Button'; }
    public function category(): string { return 'form'; }

    public function controls(): array
    {
        return [
            'text' => ['type' => 'text', 'label' => 'Button Label', 'default' => 'Send Message'],
            'loading_text' => ['type' => 'text', 'label' => 'Loading Label', 'default' => 'Sending...'],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $text = isset($node->settings['text']) && is_string($node->settings['text']) && $node->settings['text'] !== ''
            ? $node->settings['text']
            : 'Send Message';
        $loadingText = isset($node->settings['loading_text']) && is_string($node->settings['loading_text']) && $node->settings['loading_text'] !== ''
            ? $node->settings['loading_text']
            : 'Sending...';

        return sprintf(
            '<button%s type="submit" data-loading-text="%s">%s</button>',
            $this->renderRootAttrs($node, ['rgmx-form-submit']),
            esc_attr($loadingText),
            esc_html($text)
        );
    }
}
