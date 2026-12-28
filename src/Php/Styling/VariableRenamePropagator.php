<?php
declare(strict_types=1);

namespace Ragnamox\Styling;


if (!defined('ABSPATH')) {
    exit;
}
final class VariableRenamePropagator
{
    public function __construct(
        private readonly CssVariableManager $variables,
        private readonly GlobalClassRepository $globalClasses,
        private readonly ThemeStyleEngine $themeStyles,
    ) {
    }

    /**
     * Rename a CSS variable and propagate `var(--old)` -> `var(--new)` across tokens, classes, and theme styles.
     *
     * @return array{renamed: bool, old: string, new: string, replacements: int}
     */
    public function rename(string $oldName, string $newName): array
    {
        $oldVar = str_starts_with($oldName, '--') ? $oldName : '--' . $oldName;
        $newVar = str_starts_with($newName, '--') ? $newName : '--' . $newName;
        if ($oldVar === $newVar) {
            return ['renamed' => false, 'old' => $oldVar, 'new' => $newVar, 'replacements' => 0];
        }

        $count = 0;
        $vars = $this->variables->getAll();
        foreach ($vars as $idx => $var) {
            if ($var['name'] === $oldVar) {
                $vars[$idx]['name'] = $newVar;
                $count++;
            }
            $vars[$idx]['value'] = $this->replaceVarRef($var['value'], $oldVar, $newVar, $count);
        }
        $this->variables->save($vars);

        $classes = $this->globalClasses->getAll();
        $classes = $this->replaceRecursive($classes, $oldVar, $newVar, $count);
        $this->globalClasses->save($classes);

        $themes = $this->themeStyles->getAll();
        $themes = $this->replaceRecursive($themes, $oldVar, $newVar, $count);
        $this->themeStyles->save($themes);

        $components = get_option('ragnamox_components', []);
        if (is_array($components) && $components !== []) {
            $compBefore = $count;
            $updatedComponents = $this->replaceRecursive($components, $oldVar, $newVar, $count);
            if ($count > $compBefore) {
                update_option('ragnamox_components', $updatedComponents);
            }
        }

        $postIds = get_posts([
            'post_type' => 'any',
            'post_status' => ['publish', 'draft', 'private', 'pending'],
            'posts_per_page' => -1,
            'fields' => 'ids',
            'meta_key' => '_ragnamox_page_content',
        ]);
        foreach ($postIds as $pid) {
            $raw = get_post_meta((int) $pid, '_ragnamox_page_content', true);
            if (!is_string($raw) || !str_contains($raw, $oldVar)) {
                continue;
            }
            $replaced = $this->replaceVarRef($raw, $oldVar, $newVar, $count);
            if ($replaced !== $raw) {
                update_post_meta((int) $pid, '_ragnamox_page_content', wp_slash($replaced));
            }
        }

        do_action('ragnamox_global_styles_updated');

        return ['renamed' => true, 'old' => $oldVar, 'new' => $newVar, 'replacements' => $count];
    }

    private function replaceVarRef(string $value, string $oldVar, string $newVar, int &$count): string
    {
        $pattern = '/var\(\s*' . preg_quote($oldVar, '/') . '(?=\s*[,)])/';
        $replaced = preg_replace($pattern, 'var(' . $newVar, $value, -1, $hits);
        $count += $hits;

        return is_string($replaced) ? $replaced : $value;
    }

    /**
     * @template T
     * @param T $data
     * @return T
     */
    private function replaceRecursive(mixed $data, string $oldVar, string $newVar, int &$count): mixed
    {
        if (is_string($data)) {
            return $this->replaceVarRef($data, $oldVar, $newVar, $count);
        }
        if (is_array($data)) {
            foreach ($data as $k => $v) {
                $data[$k] = $this->replaceRecursive($v, $oldVar, $newVar, $count);
            }
        }
        return $data;
    }
}
