<?php
declare(strict_types=1);

namespace Ragnamox\Templates;


if (!defined('ABSPATH')) {
    exit;
}

use Ragnamox\Builder\BuilderBootstrap;

final class TemplatePostType
{
    public const POST_TYPE = 'ragnamox_template';
    public const META_TYPE = '_ragnamox_template_type';
    public const META_CONDITIONS = '_ragnamox_template_conditions';

    public function register(): void
    {
        add_action('init', [$this, 'registerPostType']);
        add_filter('manage_' . self::POST_TYPE . '_posts_columns', [$this, 'addColumns']);
        add_action('manage_' . self::POST_TYPE . '_posts_custom_column', [$this, 'renderColumn'], 10, 2);
    }

    public function registerPostType(): void
    {
        register_post_type(self::POST_TYPE, [
            'labels' => [
                'name' => __('Templates', 'ragnamox'),
                'singular_name' => __('Template', 'ragnamox'),
                'add_new_item' => __('Add New Template', 'ragnamox'),
                'edit_item' => __('Edit Template', 'ragnamox'),
            ],
            'public' => false,
            'show_ui' => true,
            'show_in_menu' => 'ragnamox-builder',
            'supports' => ['title', 'revisions'],
            'capability_type' => 'post',
            'map_meta_cap' => true,
            'show_in_rest' => true,
        ]);
    }

    /**
     * @param array<string, string> $columns
     * @return array<string, string>
     */
    public function addColumns(array $columns): array
    {
        $new = [];
        foreach ($columns as $key => $label) {
            $new[$key] = $label;
            if ($key === 'title') {
                $new['rgmx_tpl_type'] = __('Type', 'ragnamox');
                $new['rgmx_tpl_conditions'] = __('Conditions / Trigger', 'ragnamox');
                $new['rgmx_tpl_builder'] = __('Builder', 'ragnamox');
            }
        }
        return $new;
    }

    public function renderColumn(string $column, int $postId): void
    {
        if ($column === 'rgmx_tpl_type') {
            $type = (string) get_post_meta($postId, self::META_TYPE, true);
            $label = $type !== '' ? ucfirst($type) : 'Section';
            echo '<span style="display:inline-block;padding:2px 8px;border-radius:4px;background:#e4e4e7;color:#18181b;font-weight:600;font-size:11px;">' . esc_html($label) . '</span>';
            return;
        }

        if ($column === 'rgmx_tpl_conditions') {
            $raw = get_post_meta($postId, self::META_CONDITIONS, true);
            $decoded = is_string($raw) ? json_decode($raw, true) : (is_array($raw) ? $raw : []);
            if (!is_array($decoded) || $decoded === []) {
                echo '<span style="color:#64748b;">—</span>';
                return;
            }
            if (isset($decoded['popup_trigger'])) {
                $trig = (string) $decoded['popup_trigger'];
                $val = isset($decoded['popup_value']) && is_scalar($decoded['popup_value']) ? (string) $decoded['popup_value'] : '';
                echo '<code>' . esc_html($trig . ($val !== '' ? ': ' . $val : '')) . '</code>';
                return;
            }
            $rules = isset($decoded['rules']) && is_array($decoded['rules']) ? $decoded['rules'] : $decoded;
            $parts = [];
            foreach ($rules as $rule) {
                if (!is_array($rule)) {
                    continue;
                }
                $mode = (string) ($rule['mode'] ?? 'include');
                $main = (string) ($rule['main'] ?? '');
                if ($main !== '') {
                    $parts[] = ($mode === 'exclude' ? '−' : '+') . $main;
                }
            }
            echo $parts !== [] ? '<code>' . esc_html(implode(', ', $parts)) . '</code>' : '<span style="color:#64748b;">—</span>';
            return;
        }

        if ($column === 'rgmx_tpl_builder') {
            $url = add_query_arg(
                [BuilderBootstrap::QUERY_VAR => 'run', 'post_id' => $postId],
                home_url('/')
            );
            echo '<a class="button button-small" href="' . esc_url($url) . '">' . esc_html__('Edit with Ragnamox', 'ragnamox') . '</a>';
        }
    }
}
