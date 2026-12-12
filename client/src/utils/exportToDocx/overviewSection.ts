import {
  HeadingLevel,
  InternalHyperlink,
  type IParagraphOptions,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  WidthType,
} from 'docx';

import type { Attraction, DayPlan } from '@/types';

import { attractionBookmarkId, dayBookmarkId } from './bookmarks';
import {
  CONTENT_WIDTH_DXA,
  LIGHT_BORDER,
  OVERVIEW_DAY_SHADING,
  OVERVIEW_TIME_WIDTH,
  TABLE_HEADER_FILL,
} from './constants';
import { formatDayTitle } from './dayHeading';
import { textRun, uniformTableBorders } from './docxPrimitives';
import { formatTimeRange } from './timeRange';

const NAME_WIDTH = CONTENT_WIDTH_DXA - OVERVIEW_TIME_WIDTH;
const CELL_MARGINS = { top: 40, bottom: 40, left: 120, right: 120 } as const;

interface CellOptions {
  width: number;
  columnSpan?: number;
  shading?: typeof OVERVIEW_DAY_SHADING | typeof TABLE_HEADER_FILL;
}

function cell(
  content: IParagraphOptions,
  { width, columnSpan, shading }: CellOptions,
): TableCell {
  return new TableCell({
    ...(columnSpan === undefined ? {} : { columnSpan }),
    ...(shading === undefined ? {} : { shading }),
    width: { size: width, type: WidthType.DXA },
    margins: CELL_MARGINS,
    children: [new Paragraph(content)],
  });
}

function textContent(value: string, bold = false) {
  return { children: [textRun(value, { size: 20, bold })] };
}

function linkContent(anchor: string, label: string, bold = false) {
  return {
    children: [
      new InternalHyperlink({
        anchor,
        children: [textRun(label, { style: 'Hyperlink', size: 20, bold })],
      }),
    ],
  };
}

function headerRow(): TableRow {
  const shading = TABLE_HEADER_FILL;
  return new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: [
      cell(textContent('時間', true), { width: OVERVIEW_TIME_WIDTH, shading }),
      cell(textContent('景點', true), { width: NAME_WIDTH, shading }),
    ],
  });
}

function dayRow(day: DayPlan): TableRow {
  return new TableRow({
    cantSplit: true,
    children: [
      cell(linkContent(dayBookmarkId(day.id), formatDayTitle(day), true), {
        width: CONTENT_WIDTH_DXA,
        columnSpan: 2,
        shading: OVERVIEW_DAY_SHADING,
      }),
    ],
  });
}

function attractionRow(attraction: Attraction): TableRow {
  return new TableRow({
    cantSplit: true,
    children: [
      cell(textContent(formatTimeRange(attraction)), {
        width: OVERVIEW_TIME_WIDTH,
      }),
      cell(linkContent(attractionBookmarkId(attraction.id), attraction.name), {
        width: NAME_WIDTH,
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
    new Table({
      width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
      columnWidths: [OVERVIEW_TIME_WIDTH, NAME_WIDTH],
      borders: uniformTableBorders(LIGHT_BORDER),
      rows: [
        headerRow(),
        ...days.flatMap(day => [
          dayRow(day),
          ...day.attractions.map(attractionRow),
        ]),
      ],
    }),
    new Paragraph({ children: [], spacing: { before: 0, after: 200 } }),
  ];
}
