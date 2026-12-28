<?php
declare(strict_types=1);

namespace Ragnamox\Core;


if (!defined('ABSPATH')) {
    exit;
}
final class CapabilityManager
{
    public const CAP_MANAGE_SETTINGS = 'ragnamox_manage_settings';
    public const CAP_USE_BUILDER = 'ragnamox_use_builder';
    public const CAP_EDIT_GLOBAL_STYLES = 'ragnamox_edit_global_styles';
    public const CAP_EXECUTE_CODE = 'ragnamox_execute_code';
    public const CAP_USE_MCP = 'ragnamox_use_mcp';
    public const CAP_EXPORT_THEME = 'ragnamox_export_theme';

    /**
     * @return list<string>
     */
    public static function all(): array
    {
        return [
            self::CAP_MANAGE_SETTINGS,
            self::CAP_USE_BUILDER,
            self::CAP_EDIT_GLOBAL_STYLES,
            self::CAP_EXECUTE_CODE,
            self::CAP_USE_MCP,
            self::CAP_EXPORT_THEME,
        ];
    }

    public function register(): void
    {
        add_action('after_switch_theme', [$this, 'grantAdminCapabilities']);
        add_action('admin_init', [$this, 'grantAdminCapabilities']);
    }

    public function grantAdminCapabilities(): void
    {
        $role = get_role('administrator');
        if ($role === null) {
            return;
        }

        foreach (self::all() as $capability) {
            if (!$role->has_cap($capability)) {
                $role->add_cap($capability);
            }
        }
    }

    public static function currentUserCan(string $capability): bool
    {
        return current_user_can('manage_options') || current_user_can($capability);
    }

    /**
     * When Client Mode is enabled, structural mutations (components, templates, timelines, global styles,
     * HTML conversion, revision restores) are restricted to site administrators (`manage_options`).
     */
    public static function canMutateStructure(string $capability): bool
    {
        if (current_user_can('manage_options')) {
            return true;
        }
        if (!current_user_can($capability)) {
            return false;
        }
        if (class_exists(ThemeKernel::class)) {
            $settings = ThemeKernel::boot()->container()->get(\Ragnamox\Admin\SettingsRepository::class);
            if ((bool) $settings->get('client_mode_enabled', false)) {
                return false;
            }
        }
        return true;
    }
}
