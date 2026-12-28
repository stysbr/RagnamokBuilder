<?php
declare(strict_types=1);

namespace Ragnamox\Elements\Catalog;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Domain\ElementNode;
use Ragnamox\Elements\AbstractElement;
use Ragnamox\Rendering\ElementTreeRenderer;

final class FormElement extends AbstractElement
{
    public function name(): string { return 'form'; }
    public function label(): string { return 'Form'; }
    public function category(): string { return 'form'; }
    public function isNestable(): bool { return true; }

    public function controls(): array
    {
        return [
            'success_message' => ['type' => 'text', 'label' => 'Success Message', 'default' => 'Form submitted successfully.'],
            'error_message' => ['type' => 'text', 'label' => 'Error Message', 'default' => 'Submission failed. Please try again.'],
            'redirect_url' => ['type' => 'text', 'label' => 'Redirect URL (after submit)', 'default' => ''],
            'save_db' => ['type' => 'toggle', 'label' => 'Save Submission to DB', 'default' => true],
            'send_email' => ['type' => 'toggle', 'label' => 'Send Email Notification', 'default' => false],
            'email_to' => ['type' => 'text', 'label' => 'Email Recipient', 'default' => ''],
            'email_subject' => ['type' => 'text', 'label' => 'Email Subject', 'default' => 'New Form Submission'],
            'webhook_url' => ['type' => 'text', 'label' => 'Webhook URL (POST JSON)', 'default' => ''],
        ];
    }

    public function render(ElementNode $node, string $childrenHtml = ''): string
    {
        $actionUrl = esc_url(admin_url('admin-ajax.php'));
        $ownerPostId = ElementTreeRenderer::currentOwnerPostId();
        $postId = $ownerPostId > 0 ? $ownerPostId : (int) get_queried_object_id();
        $nonce = wp_nonce_field('ragnamox_form_submit', '_rgmx_nonce', true, false);
        $hidden = sprintf(
            '<input type="hidden" name="action" value="ragnamox_form_submit">'
            . '<input type="hidden" name="form_id" value="%s">'
            . '<input type="hidden" name="post_id" value="%d">'
            . '<input type="text" name="_rgmx_hp" value="" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0;" aria-hidden="true">',
            esc_attr($node->id),
            $postId
        );
        return sprintf(
            '<form%s method="post" action="%s" data-rgmx-form="%s">%s%s%s<div class="rgmx-form-status" role="status" aria-live="polite"></div></form>',
            $this->renderRootAttrs($node, ['rgmx-form']),
            $actionUrl,
            esc_attr($node->id),
            $nonce,
            $hidden,
            $childrenHtml
        );
    }
}
