<?php
declare(strict_types=1);

namespace Ragnamox\Mcp;


if (!defined('ABSPATH')) {
    exit;
}
final class McpDispatcher
{
    public const PROTOCOL_VERSION = '2025-03-26';

    public function __construct(
        private readonly McpToolRegistry $toolRegistry,
    ) {
    }

    /**
     * Handle a single JSON-RPC 2.0 request. Returns null for notifications (no response required).
     *
     * @param array<string, mixed> $payload
     * @return array<string, mixed>|null
     */
    public function dispatch(array $payload): ?array
    {
        $hasId = array_key_exists('id', $payload) && $payload['id'] !== null;
        $id = $payload['id'] ?? null;
        $method = isset($payload['method']) && is_string($payload['method']) ? $payload['method'] : '';
        $params = isset($payload['params']) && is_array($payload['params']) ? $payload['params'] : [];

        // Per JSON-RPC 2.0, notifications have no id and MUST NOT receive a response body.
        if (str_starts_with($method, 'notifications/') || (!$hasId && $method !== '' && $method !== 'initialize')) {
            return null;
        }

        return match ($method) {
            'initialize' => $this->result($id, [
                'protocolVersion' => self::PROTOCOL_VERSION,
                'capabilities' => ['tools' => (object) []],
                'serverInfo' => [
                    'name' => 'ragnamox-builder',
                    'version' => defined('RAGNAMOX_VERSION') ? RAGNAMOX_VERSION : '0.1.0',
                ],
            ]),
            'ping' => $this->result($id, (object) []),
            'tools/list' => $this->result($id, ['tools' => $this->toolRegistry->list()]),
            'tools/call' => $this->handleToolCall($id, $params),
            default => $this->error($id, -32601, sprintf('Method not found: %s', $method)),
        };
    }

    /**
     * @param array<string, mixed> $params
     * @return array<string, mixed>
     */
    private function handleToolCall(mixed $id, array $params): array
    {
        $name = isset($params['name']) && is_string($params['name']) ? $params['name'] : '';
        $arguments = isset($params['arguments']) && is_array($params['arguments']) ? $params['arguments'] : [];

        if ($name === '' || !$this->toolRegistry->has($name)) {
            return $this->error($id, -32602, sprintf('Unknown tool: %s', $name));
        }

        try {
            $output = $this->toolRegistry->call($name, $arguments);
        } catch (\Throwable $e) {
            if (defined('WP_DEBUG') && WP_DEBUG) {
                error_log(sprintf('[Ragnamox MCP] Tool "%s" failed: %s', $name, $e->getMessage()));
            }
            return $this->error($id, -32603, sprintf('Tool "%s" failed due to an internal error.', $name));
        }
        $encoded = json_encode($output, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

        return $this->result($id, [
            'content' => [
                [
                    'type' => 'text',
                    'text' => is_string($encoded) ? $encoded : '{}',
                ],
            ],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function result(mixed $id, mixed $result): array
    {
        return [
            'jsonrpc' => '2.0',
            'id' => $id,
            'result' => $result,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function error(mixed $id, int $code, string $message): array
    {
        return [
            'jsonrpc' => '2.0',
            'id' => $id,
            'error' => ['code' => $code, 'message' => $message],
        ];
    }
}
