import { describe, expect, it } from 'vitest';
import { computeTimelineDuration, type MotionTimeline } from '@shared/motion';

describe('computeTimelineDuration', () => {
  it('returns the max delay + duration across all tweens', () => {
    const timeline: MotionTimeline = {
      id: 'tl_1',
      name: 'Hero Reveal',
      trigger: 'scroll',
      scrollTrigger: null,
      tweens: [
        { id: 't1', targetId: 'rgm_a', method: 'from', duration: 0.6, delay: 0, ease: 'power2.out', stagger: 0 },
        { id: 't2', targetId: 'rgm_b', method: 'from', duration: 0.8, delay: 0.4, ease: 'power3.out', stagger: 0 },
      ],
    };

    expect(computeTimelineDuration(timeline)).toBe(1.2);
  });
});
