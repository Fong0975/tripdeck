import { format, parseISO } from 'date-fns';
import { zhTW } from 'date-fns/locale/zh-TW';
import { Bookmark, HeadingLevel, Paragraph } from 'docx';

import type { DayPlan } from '@/types';

import { dayBookmarkId } from './bookmarks';
import { COLORS, DAY_HEADING_SHADING } from './constants';
import { textRun } from './docxPrimitives';

/** @returns A day's title, e.g. 「第 1 天 · 9月10日 (星期四)」. */
export function formatDayTitle(day: DayPlan): string {
  const date = format(parseISO(day.date), 'M月d日 (EEEE)', { locale: zhTW });
  return `第 ${day.day} 天 · ${date}`;
}

/**
 * Builds a day's heading: white text on a blue band, bookmarked for the
 * overview links, and always starting a new page.
 *
 * @param day - The day being introduced.
 */
export function makeDayHeading(day: DayPlan): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore: true,
    shading: DAY_HEADING_SHADING,
    spacing: { before: 0, after: 120 },
    children: [
      new Bookmark({
        id: dayBookmarkId(day.id),
        children: [textRun(formatDayTitle(day), { color: COLORS.onPrimary })],
      }),
    ],
  });
}
