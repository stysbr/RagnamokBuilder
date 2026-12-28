<?php
declare(strict_types=1);

namespace Ragnamox\Mcp;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Admin\SettingsRepository;
use Ragnamox\Core\CapabilityManager;
use Ragnamox\Storage\SaveCoordinator;
use WP_REST_Request;

final class McpAuthGuard
{
    public function __construct(
        private readonly SettingsRepository $settingsRepository,
    ) {
    }

    /**
     * @param WP_REST_Request<array<string, mixed>> $request
     */
    public function authorize(WP_REST_Request $request): bool
    {
        SaveCoordinator::setMcpBearerContext(false);

        if (!(bool) $this->settingsRepository->get('enable_mcp_server', true)) {
            return false;
        }

        if (CapabilityManager::currentUserCan(CapabilityManager::CAP_USE_MCP)) {
            return true;
        }

        $storedHash = (string) $this->settingsRepository->get('mcp_token_hash', '');
        if ($storedHash === '') {
            return false;
        }

        $header = $request->get_header('authorization');
        if (!is_string($header) || !str_starts_with($header, 'Bearer ')) {
            return false;
        }

        $token = trim(substr($header, 7));
        if ($token === '') {
            return false;
        }

        $valid = hash_equals($storedHash, hash('sha256', $token));
        if ($valid) {
            SaveCoordinator::setMcpBearerContext(true);
        }

        return $valid;
    }
}
