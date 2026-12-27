<?php
declare(strict_types=1);

namespace Ragnamok\Mcp;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Mcp\Tools\PageTools;
use Ragnamok\Mcp\Tools\StyleTools;
use Ragnamok\Mcp\Tools\WorkflowTools;

final class McpToolRegistry
{
    /** @var array<string, array{description: string, inputSchema: array<string, mixed>, handler: callable(array<string, mixed>): mixed}> */
    private array $tools = [];

    public function __construct(
        PageTools $pageTools,
        StyleTools $styleTools,
        WorkflowTools $workflowTools,
    ) {
        $this->tools = array_merge(
            $pageTools->definitions(),
            $styleTools->definitions(),
            $workflowTools->definitions(),
        );
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function list(): array
    {
        $items = [];
        foreach ($this->tools as $name => $def) {
            $items[] = [
                'name' => $name,
                'description' => $def['description'],
                'inputSchema' => $def['inputSchema'],
            ];
        }

        return $items;
    }

    /**
     * @param array<string, mixed> $arguments
     */
    public function call(string $name, array $arguments): mixed
    {
        if (!isset($this->tools[$name])) {
            return ['error' => sprintf('Unknown MCP tool: %s', $name)];
        }

        return ($this->tools[$name]['handler'])($arguments);
    }

    public function has(string $name): bool
    {
        return isset($this->tools[$name]);
    }
}
