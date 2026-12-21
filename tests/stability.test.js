import { describe, expect, it } from 'vitest';
import { createStableResultTracker } from '../src/recognition/stability';

describe('连续识别稳定确认', () => {
  const first = { mapId: 'aolai', x: 17, y: 86 };
  const second = { mapId: 'putuo', x: 81, y: 53 };

  it('连续两帧一致才提交，已提交结果不重复触发', () => {
    const tracker = createStableResultTracker();
    expect(tracker.push(first)).toBeNull();
    expect(tracker.push(first)).toEqual(first);
    expect(tracker.push(first)).toBeNull();
  });

  it('任务变化或无结果会重新累计确认帧', () => {
    const tracker = createStableResultTracker();
    expect(tracker.push(first)).toBeNull();
    expect(tracker.push(second)).toBeNull();
    expect(tracker.push(second)).toEqual(second);
    expect(tracker.push(null)).toBeNull();
    expect(tracker.push(first)).toBeNull();
    expect(tracker.push(first)).toEqual(first);
  });
});
