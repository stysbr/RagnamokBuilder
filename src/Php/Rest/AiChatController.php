<?php
declare(strict_types=1);

namespace Ragnamox\Rest;

if (!defined('ABSPATH')) {
    exit;
}

use Ragnamox\Admin\SecretCipher;
use Ragnamox\Admin\SettingsRepository;
use Ragnamox\Mcp\McpToolRegistry;
use WP_REST_Request;
use WP_REST_Response;

final class AiChatController extends BaseController
{
    private const MAX_TOOL_ROUNDS = 6;
    private const MAX_MESSAGES = 24;
    private const REQUEST_TIMEOUT = 45;

    public function __construct(
        private readonly SettingsRepository $settings,
        private readonly McpToolRegistry $toolRegistry,
    ) {
    }

    public function registerRoutes(): void
    {
        register_rest_route(self::NAMESPACE, '/ai/status', [
            'methods' => 'GET',
            'callback' => [$this, 'status'],
            'permission_callback' => fn(): bool => $this->canManageSettings(),
        ]);

        register_rest_route(self::NAMESPACE, '/ai/test', [
            'methods' => 'POST',
            'callback' => [$this, 'testConnection'],
            'permission_callback' => fn(): bool => $this->canManageSettings(),
        ]);

        register_rest_route(self::NAMESPACE, '/ai/chat', [
            'methods' => 'POST',
            'callback' => [$this, 'chat'],
            'permission_callback' => fn(): bool => $this->canManageSettings(),
        ]);
    }

    public function status(): WP_REST_Response
    {
        $public = $this->settings->getPublicView();
        $configured = $this->settings->isAiConfigured();

        return $this->ok([
            'configured' => $configured,
            'provider' => (string) ($public['ai_provider'] ?? 'ragnamox_gateway'),
            'model' => (string) ($public['ai_model'] ?? 'gpt-4o-mini'),
            'base_url' => $this->settings->getResolvedAiBaseUrl(),
            'hint' => (string) ($public['ai_api_key_hint'] ?? ''),
            'auto_execute' => (bool) ($public['ai_auto_execute'] ?? true),
            'tools_count' => count($this->toolRegistry->list()),
        ]);
    }

    public function testConnection(): WP_REST_Response
    {
        $apiKey = $this->settings->getAiApiKey();
        $baseUrl = $this->settings->getResolvedAiBaseUrl();
        $model = (string) $this->settings->get('ai_model', 'gpt-4o-mini');

        if ($apiKey === '' || $baseUrl === '') {
            return $this->ok([
                'ok' => false,
                'message' => 'API key or Base URL is not configured yet.',
            ], 400);
        }

        if (!SecretCipher::isSafeGatewayUrl($baseUrl)) {
            return $this->ok([
                'ok' => false,
                'message' => 'Blocked unsafe gateway URL. Use HTTPS (or localhost in dev mode).',
            ], 400);
        }

        $res = $this->sendChatCompletion($baseUrl, $apiKey, [
            'model' => $model,
            'messages' => [
                ['role' => 'user', 'content' => 'Reply with OK.'],
            ],
            'max_tokens' => 8,
            'temperature' => 0,
        ]);

        if (!$res['ok']) {
            return $this->ok([
                'ok' => false,
                'message' => $res['error'],
            ], 502);
        }

        return $this->ok([
            'ok' => true,
            'model' => $model,
            'message' => sprintf('Connected to %s (%s).', $baseUrl, $model),
        ]);
    }

    /**
     * @param WP_REST_Request<array<string, mixed>> $request
     */
    public function chat(WP_REST_Request $request): WP_REST_Response
    {
        $apiKey = $this->settings->getAiApiKey();
        $baseUrl = $this->settings->getResolvedAiBaseUrl();
        $model = (string) $this->settings->get('ai_model', 'gpt-4o-mini');

        if ($apiKey === '' || $baseUrl === '') {
            return $this->ok([
                'ok' => false,
                'error' => 'AI Gateway is not configured. Add an API key in Ragnamox Settings → AI & MCP.',
            ], 400);
        }

        if (!SecretCipher::isSafeGatewayUrl($baseUrl)) {
            return $this->ok([
                'ok' => false,
                'error' => 'Gateway URL rejected by SSRF security policy.',
            ], 400);
        }

        $body = $this->jsonBody($request);
        $rawMessages = isset($body['messages']) && is_array($body['messages']) ? $body['messages'] : [];
        $pageId = isset($body['page_id']) ? (int) $body['page_id'] : 0;
        $elementContext = isset($body['element_context']) && is_string($body['element_context'])
            ? trim($body['element_context'])
            : '';

        if ($rawMessages === []) {
            return $this->ok(['ok' => false, 'error' => 'Messages array is required.'], 400);
        }

        $systemParts = [
            'You are Ragnamox AI, the built-in WordPress visual builder assistant inside Ragnamox Builder.',
            'You have direct access to Ragnamox native MCP tools and execute them directly when the user asks to inspect, create, update, style, or delete elements on the page.',
            'Native-first rule: Before building new sections, check get_elements_schema, get_global_styles, and list_components. Prefer native Ragnamox widgets (section, container, div, heading, text, button, image, form, back-to-top, etc.), native _-prefixed style keys (_padding, _margin, _color, _backgroundColor, _fontSize, etc.), existing CSS variables (var(--...)), global classes, and reusable components so every value shows in the Inspector panel. If custom CSS is required, ALWAYS place it in `_cssCustom` so it is visibly editable in the Custom CSS panel. Use `code` or `custom-html` ONLY when no native widget exists (such as custom `<canvas>` animations or specialized scripts).',
            'When the user refers to "this element", "it", or "selected element", use the selected element context below.',
            'Be concise, practical, and clearly report what tool actions you executed.',
        ];
        if ($pageId > 0) {
            $systemParts[] = sprintf('Current Page ID: %d', $pageId);
        }
        if ($elementContext !== '') {
            $systemParts[] = "Currently Selected Element Context:\n" . substr($elementContext, 0, 6000);
        }

        $messages = [
            ['role' => 'system', 'content' => implode("\n\n", $systemParts)],
        ];

        $sliced = array_slice($rawMessages, -self::MAX_MESSAGES);
        foreach ($sliced as $msg) {
            if (!is_array($msg)) {
                continue;
            }
            $role = isset($msg['role']) && is_string($msg['role']) ? $msg['role'] : '';
            $content = isset($msg['content']) && is_string($msg['content']) ? trim($msg['content']) : '';
            if (!in_array($role, ['user', 'assistant'], true) || $content === '') {
                continue;
            }
            $messages[] = ['role' => $role, 'content' => substr($content, 0, 8000)];
        }

        $tools = $this->buildOpenAiTools();
        $toolLog = [];
        $didMutate = false;
        $reply = '';

        for ($round = 0; $round < self::MAX_TOOL_ROUNDS; $round++) {
            $payload = [
                'model' => $model,
                'messages' => $messages,
                'temperature' => 0.2,
            ];
            if ($tools !== []) {
                $payload['tools'] = $tools;
                $payload['tool_choice'] = 'auto';
            }

            $res = $this->sendChatCompletion($baseUrl, $apiKey, $payload);
            if (!$res['ok']) {
                return $this->ok([
                    'ok' => false,
                    'error' => $res['error'],
                    'tool_calls' => $toolLog,
                    'did_mutate' => $didMutate,
                ], 502);
            }

            $assistantMsg = $res['message'];
            $toolCalls = isset($assistantMsg['tool_calls']) && is_array($assistantMsg['tool_calls'])
                ? $assistantMsg['tool_calls']
                : [];

            if ($toolCalls === []) {
                $reply = isset($assistantMsg['content']) && is_string($assistantMsg['content'])
                    ? trim($assistantMsg['content'])
                    : 'Done.';
                break;
            }

            $messages[] = $assistantMsg;

            foreach ($toolCalls as $call) {
                if (!is_array($call)) {
                    continue;
                }
                $callId = isset($call['id']) && is_string($call['id']) ? $call['id'] : ('call_' . $round);
                $fn = isset($call['function']) && is_array($call['function']) ? $call['function'] : [];
                $name = isset($fn['name']) && is_string($fn['name']) ? $fn['name'] : '';
                $rawArgs = isset($fn['arguments']) && is_string($fn['arguments']) ? $fn['arguments'] : '{}';
                $args = json_decode($rawArgs, true);
                if (!is_array($args)) {
                    $args = [];
                }

                if ($name === '' || !$this->toolRegistry->has($name)) {
                    $output = ['error' => sprintf('Unknown tool: %s', $name)];
                    $ok = false;
                } else {
                    try {
                        $output = $this->toolRegistry->call($name, $args);
                        $ok = true;
                        if ($this->isMutatingTool($name)) {
                            $didMutate = true;
                        }
                    } catch (\Throwable) {
                        $output = ['error' => 'Tool execution failed due to an internal error.'];
                        $ok = false;
                    }
                }

                $encoded = json_encode($output, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
                $encodedStr = is_string($encoded) ? $encoded : '{}';

                $toolLog[] = [
                    'name' => $name,
                    'ok' => $ok,
                    'args' => $args,
                    'summary' => substr($encodedStr, 0, 220),
                ];

                $messages[] = [
                    'role' => 'tool',
                    'tool_call_id' => $callId,
                    'content' => substr($encodedStr, 0, 12000),
                ];
            }
        }

        if ($reply === '' && $toolLog !== []) {
            $reply = sprintf('Executed %d tool action(s). Canvas synced.', count($toolLog));
        }

        return $this->ok([
            'ok' => true,
            'reply' => $reply,
            'tool_calls' => $toolLog,
            'did_mutate' => $didMutate,
            'model' => $model,
        ]);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function buildOpenAiTools(): array
    {
        $out = [];
        foreach ($this->toolRegistry->list() as $tool) {
            if (!is_array($tool) || empty($tool['name'])) {
                continue;
            }
            $schema = isset($tool['inputSchema']) && is_array($tool['inputSchema'])
                ? $tool['inputSchema']
                : ['type' => 'object', 'properties' => (object) []];

            $out[] = [
                'type' => 'function',
                'function' => [
                    'name' => (string) $tool['name'],
                    'description' => isset($tool['description']) ? (string) $tool['description'] : '',
                    'parameters' => $schema,
                ],
            ];
        }

        return $out;
    }

    private function isMutatingTool(string $name): bool
    {
        foreach (['list_', 'get_', 'read_', 'search_', 'export_', 'describe_'] as $prefix) {
            if (str_starts_with($name, $prefix)) {
                return false;
            }
        }
        return true;
    }

    /**
     * @param array<string, mixed> $payload
     * @return array{ok: bool, message: array<string, mixed>, error: string}
     */
    private function sendChatCompletion(string $baseUrl, string $apiKey, array $payload): array
    {
        $endpoint = rtrim($baseUrl, '/') . '/chat/completions';
        $headers = [
            'Content-Type' => 'application/json',
            'Authorization' => 'Bearer ' . $apiKey,
        ];

        $host = strtolower((string) (wp_parse_url($baseUrl, PHP_URL_HOST) ?? ''));
        if ($host === 'openrouter.ai') {
            $headers['HTTP-Referer'] = home_url('/');
            $headers['X-Title'] = 'Ragnamox Builder';
        }

        $response = wp_remote_post($endpoint, [
            'timeout' => self::REQUEST_TIMEOUT,
            'headers' => $headers,
            'body' => (string) wp_json_encode($payload),
            'redirection' => 2,
        ]);

        if (is_wp_error($response)) {
            return [
                'ok' => false,
                'message' => [],
                'error' => 'Gateway request failed: ' . $response->get_error_message(),
            ];
        }

        $code = (int) wp_remote_retrieve_response_code($response);
        $rawBody = (string) wp_remote_retrieve_body($response);
        $decoded = json_decode($rawBody, true);

        if ($code < 200 || $code >= 300) {
            $errMsg = sprintf('Gateway returned HTTP %d.', $code);
            if (is_array($decoded) && isset($decoded['error']['message']) && is_string($decoded['error']['message'])) {
                $errMsg = $decoded['error']['message'];
            }
            return [
                'ok' => false,
                'message' => [],
                'error' => $errMsg,
            ];
        }

        $msg = is_array($decoded) ? ($decoded['choices'][0]['message'] ?? null) : null;
        if (!is_array($msg)) {
            return [
                'ok' => false,
                'message' => [],
                'error' => 'Gateway returned an unexpected response format.',
            ];
        }

        return [
            'ok' => true,
            'message' => $msg,
            'error' => '',
        ];
    }
}
