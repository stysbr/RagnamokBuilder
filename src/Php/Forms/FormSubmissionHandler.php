<?php
declare(strict_types=1);

namespace Ragnamox\Forms;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Storage\PageContentRepository;

final class FormSubmissionHandler
{
    public function register(): void
    {
        add_action('wp_ajax_ragnamox_form_submit', [$this, 'handleAjax']);
        add_action('wp_ajax_nopriv_ragnamox_form_submit', [$this, 'handleAjax']);
    }

    public function handleAjax(): void
    {
        $nonce = isset($_POST['_rgmx_nonce']) && is_string($_POST['_rgmx_nonce'])
            ? (string) wp_unslash($_POST['_rgmx_nonce'])
            : '';
        if ($nonce === '' || !wp_verify_nonce($nonce, 'ragnamox_form_submit')) {
            wp_send_json_error(['message' => 'Invalid security token.'], 403);
        }

        if (!empty($_POST['_rgmx_hp'])) {
            wp_send_json_success(['message' => 'Submitted.']);
        }

        $ipHash = hash('sha256', isset($_SERVER['REMOTE_ADDR']) && is_string($_SERVER['REMOTE_ADDR']) ? (string) wp_unslash($_SERVER['REMOTE_ADDR']) : '');
        $rateKey = 'rgmx_form_rl_' . substr($ipHash, 0, 20);
        $hits = (int) get_transient($rateKey);
        if ($hits >= 15) {
            wp_send_json_error(['message' => 'Too many submissions. Please wait a minute and try again.'], 429);
        }
        set_transient($rateKey, $hits + 1, 60);

        $formId = isset($_POST['form_id']) && is_scalar($_POST['form_id'])
            ? sanitize_key((string) wp_unslash($_POST['form_id']))
            : '';
        $postId = isset($_POST['post_id']) ? absint(wp_unslash($_POST['post_id'])) : 0;

        if ($postId <= 0 || $formId === '') {
            wp_send_json_error(['message' => 'Invalid form reference.'], 400);
        }
        $postStatus = get_post_status($postId);
        if ($postStatus !== 'publish' && !current_user_can('read_post', $postId)) {
            wp_send_json_error(['message' => 'Form is not available.'], 404);
        }

        $formSettings = $this->findFormSettings($postId, $formId);
        if ($formSettings === null) {
            wp_send_json_error(['message' => 'Form not found.'], 404);
        }

        $fields = [];
        $maxFields = 50;
        $maxFieldBytes = 10000;
        foreach ($_POST as $key => $value) {
            if (str_starts_with((string) $key, '_rgmx_') || $key === 'action' || $key === 'form_id' || $key === 'post_id') {
                continue;
            }
            if (count($fields) >= $maxFields) {
                wp_send_json_error(['message' => 'Too many form fields submitted.'], 400);
            }
            $cleanKey = sanitize_key((string) $key);
            if ($cleanKey === '') {
                continue;
            }
            if (is_array($value)) {
                $joined = implode(', ', array_map(
                    static fn($v): string => is_scalar($v) ? sanitize_text_field((string) wp_unslash($v)) : '',
                    array_slice($value, 0, 50)
                ));
                $fields[$cleanKey] = substr($joined, 0, $maxFieldBytes);
            } else {
                $sanitized = is_scalar($value) ? sanitize_textarea_field((string) wp_unslash($value)) : '';
                $fields[$cleanKey] = substr($sanitized, 0, $maxFieldBytes);
            }
        }

        $payloadJson = (string) wp_json_encode($fields);
        if (strlen($payloadJson) > 65536) {
            wp_send_json_error(['message' => 'Submission payload exceeds maximum size.'], 413);
        }

        $saveDb = array_key_exists('save_db', $formSettings) ? (bool) $formSettings['save_db'] : true;

        if ($saveDb) {
            global $wpdb;
            $wpdb->insert(SubmissionTableSchema::tableName(), [
                'form_id' => $formId,
                'post_id' => $postId,
                'payload' => $payloadJson,
                'ip_hash' => $ipHash,
                'created_at' => current_time('mysql', true),
            ]);
        }

        if (!empty($formSettings['send_email']) && !empty($formSettings['email_to']) && is_string($formSettings['email_to'])) {
            $to = sanitize_email($formSettings['email_to']);
            if ($to !== '') {
                $subject = isset($formSettings['email_subject']) && is_string($formSettings['email_subject']) && $formSettings['email_subject'] !== ''
                    ? sanitize_text_field($formSettings['email_subject'])
                    : 'New Form Submission';
                $lines = [];
                foreach ($fields as $k => $v) {
                    $lines[] = ucfirst(str_replace('_', ' ', $k)) . ': ' . $v;
                }
                wp_mail($to, $subject, implode("\n", $lines));
            }
        }

        if (!empty($formSettings['webhook_url']) && is_string($formSettings['webhook_url'])) {
            $webhook = esc_url_raw($formSettings['webhook_url'], ['https', 'http']);
            if ($webhook !== '' && wp_http_validate_url($webhook)) {
                wp_safe_remote_post($webhook, [
                    'timeout' => 5,
                    'blocking' => false,
                    'headers' => ['Content-Type' => 'application/json'],
                    'body' => (string) wp_json_encode(['form_id' => $formId, 'post_id' => $postId, 'fields' => $fields]),
                ]);
            }
        }

        $successMessage = isset($formSettings['success_message']) && is_string($formSettings['success_message']) && trim($formSettings['success_message']) !== ''
            ? sanitize_text_field($formSettings['success_message'])
            : __('Form submitted successfully.', 'ragnamox');

        $response = ['message' => $successMessage];
        if (!empty($formSettings['redirect_url']) && is_string($formSettings['redirect_url'])) {
            $redirect = esc_url_raw($formSettings['redirect_url'], ['https', 'http']);
            if ($redirect !== '') {
                $response['redirect_url'] = $redirect;
            }
        }

        do_action('ragnamox_form_submitted', $formId, $fields, $postId);
        wp_send_json_success($response);
    }

    /**
     * @return array<string, mixed>|null
     */
    private function findFormSettings(int $postId, string $formId): ?array
    {
        if ($postId <= 0 || $formId === '') {
            return null;
        }
        $elements = (new PageContentRepository())->getElements($postId);
        foreach ($elements as $el) {
            if (!is_array($el) || ($el['name'] ?? '') !== 'form') {
                continue;
            }
            if (sanitize_key((string) ($el['id'] ?? '')) === $formId) {
                return isset($el['settings']) && is_array($el['settings']) ? $el['settings'] : [];
            }
        }
        return null;
    }
}
