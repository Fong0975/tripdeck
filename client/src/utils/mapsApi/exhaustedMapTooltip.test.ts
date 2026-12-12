import { format, parseISO } from 'date-fns';
import { describe, expect, it } from 'vitest';

import { exhaustedMapTooltip } from './exhaustedMapTooltip';

const RESET_AT = '2026-10-25T07:00:00.000Z';
const FALLBACK = '今日地圖額度已用完，請明天再試';

describe('exhaustedMapTooltip', () => {
  it.each([
    {
      description: 'a reset time',
      resetAt: RESET_AT,
      expected: `今日地圖額度已用完，將於 ${format(parseISO(RESET_AT), 'M/d HH:mm')} 重置`,
    },
    { description: 'no reset time', resetAt: null, expected: FALLBACK },
    {
      description: 'an unparseable reset time',
      resetAt: 'garbage',
      expected: FALLBACK,
    },
  ])('explains the quota with $description', ({ resetAt, expected }) => {
    expect(exhaustedMapTooltip(resetAt)).toBe(expected);
  });
});
