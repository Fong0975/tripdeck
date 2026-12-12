import { describe, expect, it, vi } from 'vitest';

import { textRun } from '@/test-utils/docx';
import { makeDay } from '@/test-utils/fixtures';

import { COLORS, DAY_HEADING_SHADING } from './constants';
import { formatDayTitle, makeDayHeading } from './dayHeading';

vi.mock('docx');

describe('formatDayTitle', () => {
  it.each([
    { day: 1, date: '2026-09-10', expected: '第 1 天 · 9月10日 (星期四)' },
    { day: 4, date: '2026-09-13', expected: '第 4 天 · 9月13日 (星期日)' },
  ])('formats day $day', ({ day, date, expected }) => {
    expect(formatDayTitle(makeDay({ day, date }))).toBe(expected);
  });
});

describe('makeDayHeading', () => {
  it('builds a bookmarked level-1 heading on a new page', () => {
    const day = makeDay({ id: 3, day: 2, date: '2026-09-11' });

    expect(makeDayHeading(day)).toEqual({
      type: 'Paragraph',
      options: {
        heading: 'Heading1',
        pageBreakBefore: true,
        shading: DAY_HEADING_SHADING,
        spacing: { before: 0, after: 120 },
        children: [
          {
            type: 'Bookmark',
            options: {
              id: 'day_3',
              children: [
                textRun(formatDayTitle(day), { color: COLORS.onPrimary }),
              ],
            },
          },
        ],
      },
    });
  });
});
