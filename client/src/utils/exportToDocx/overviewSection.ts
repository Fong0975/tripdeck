import {
  HeadingLevel,
  InternalHyperlink,
  Paragraph,
  type Table,
  TableRow,
} from 'docx';

import type { Attraction, DayPlan } from '@/types';

import { attractionBookmarkId, dayBookmarkId } from './bookmarks';
import {
  CONTENT_WIDTH_DXA,
  OVERVIEW_DAY_SHADING,
  TIME_COLUMN_WIDTH,
  TIME_CONTENT_WIDTH,
} from './constants';
import { formatDayTitle } from './dayHeading';
import { paddedCell, textRun } from './docxPrimitives';
import { formatTimeRange } from './timeRange';
import { makeTimeTable } from './timeTable';

function linkParagraph(anchor: string, label: string, bold = false): Paragraph {
  return new Paragraph({
    children: [
      new InternalHyperlink({
        anchor,
        children: [textRun(label, { style: 'Hyperlink', size: 20, bold })],
      }),
    ],
  });
}

function dayRow(day: DayPlan): TableRow {
  return new TableRow({
    cantSplit: true,
    children: [
      paddedCell({
        width: CONTENT_WIDTH_DXA,
        columnSpan: 2,
        shading: OVERVIEW_DAY_SHADING,
        children: [
          linkParagraph(dayBookmarkId(day.id), formatDayTitle(day), true),
        ],
      }),
    ],
  });
}

function attractionRow(attraction: Attraction): TableRow {
  return new TableRow({
    cantSplit: true,
    children: [
      paddedCell({
        width: TIME_COLUMN_WIDTH,
        children: [
          new Paragraph({
            children: [textRun(formatTimeRange(attraction), { size: 20 })],
          }),
        ],
      }),
      paddedCell({
        width: TIME_CONTENT_WIDTH,
        children: [
          linkParagraph(attractionBookmarkId(attraction.id), attraction.name),
        ],
      }),
    ],
  });
}

/**
 * Builds the text overview of the whole trip: one table listing every day and
 * its attractions, each linking to its place in the itinerary.
 *
 * @param days - The trip's days.
 * @returns The section, or nothing when the trip has no days.
 */
export function makeOverviewSection(days: DayPlan[]): (Paragraph | Table)[] {
  if (days.length === 0) {
    return [];
  }
  return [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      pageBreakBefore: true,
      spacing: { before: 0, after: 160 },
      children: [textRun('行程總覽')],
    }),
    makeTimeTable(
      '景點',
      days.flatMap(day => [dayRow(day), ...day.attractions.map(attractionRow)]),
    ),
    new Paragraph({ children: [], spacing: { before: 0, after: 200 } }),
  ];
}
