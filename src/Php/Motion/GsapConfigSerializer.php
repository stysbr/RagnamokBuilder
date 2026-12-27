<?php
declare(strict_types=1);

namespace Ragnamok\Motion;


if (!defined('ABSPATH')) {
    exit;
}
final class GsapConfigSerializer
{
    /**
     * Serialize page timelines into a lightweight JSON payload embedded only when timelines exist.
     *
     * @param list<array<string, mixed>> $timelines
     */
    public function serialize(array $timelines): string
    {
        if ($timelines === []) {
            return '';
        }

        $safe = [];
        foreach ($timelines as $tl) {
            if (!is_array($tl) || empty($tl['id'])) {
                continue;
            }
            $safe[] = [
                'id' => (string) $tl['id'],
                'name' => isset($tl['name']) && is_string($tl['name']) ? $tl['name'] : 'Timeline',
                'enabled' => isset($tl['enabled']) ? (bool) $tl['enabled'] : true,
                'trigger' => isset($tl['trigger']) && is_string($tl['trigger']) ? $tl['trigger'] : 'load',
                'triggerSelector' => isset($tl['triggerSelector']) && is_string($tl['triggerSelector']) ? $tl['triggerSelector'] : '',
                'matchMedia' => isset($tl['matchMedia']) && is_string($tl['matchMedia']) ? $tl['matchMedia'] : 'all',
                'respectReducedMotion' => isset($tl['respectReducedMotion']) ? (bool) $tl['respectReducedMotion'] : true,
                'repeat' => isset($tl['repeat']) && is_numeric($tl['repeat']) ? (int) $tl['repeat'] : 0,
                'yoyo' => isset($tl['yoyo']) ? (bool) $tl['yoyo'] : false,
                'scrollTrigger' => isset($tl['scrollTrigger']) && is_array($tl['scrollTrigger']) ? $tl['scrollTrigger'] : null,
                'tweens' => isset($tl['tweens']) && is_array($tl['tweens']) ? array_values($tl['tweens']) : [],
            ];
        }

        return $safe === [] ? '' : (string) wp_json_encode($safe, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
    }
}
