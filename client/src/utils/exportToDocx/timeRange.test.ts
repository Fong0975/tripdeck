import { describe, expect, it } from 'vitest';

import { formatTimeRange } from './timeRange';

describe('formatTimeRange', () => {
  it.each([
    { startTime: '09:00', endTime: '11:00', expected: '09:00 – 11:00' },
    { startTime: '09:00', endTime: null, expected: '09:00 – –' },
    { startTime: null, endTime: '11:00', expected: '– – 11:00' },
    { startTime: null, endTime: null, expected: '' },
  ])('formats $startTime to $endTime', ({ startTime, endTime, expected }) => {
    expect(formatTimeRange({ startTime, endTime })).toBe(expected);
  });
});
