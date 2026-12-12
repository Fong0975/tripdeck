import { Paragraph, Table, TableRow, WidthType } from 'docx';

import {
  CONTENT_WIDTH_DXA,
  LIGHT_BORDER,
  TABLE_HEADER_SHADING,
  TIME_COLUMN_WIDTH,
  TIME_CONTENT_WIDTH,
} from './constants';
import { paddedCell, textRun, uniformTableBorders } from './docxPrimitives';

function headerRow(contentLabel: string): TableRow {
  const heading = (label: string, width: number) =>
    paddedCell({
      width,
      shading: TABLE_HEADER_SHADING,
      children: [
        new Paragraph({
          children: [textRun(label, { bold: true, size: 20 })],
        }),
      ],
    });

  return new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: [
      heading('時間', TIME_COLUMN_WIDTH),
      heading(contentLabel, TIME_CONTENT_WIDTH),
    ],
  });
}

/**
 * Builds a full-width "time | content" table whose header row repeats on every
 * page the table runs onto.
 *
 * @param contentLabel - Header of the content column.
 * @param rows - The body rows, each two columns wide.
 */
export function makeTimeTable(contentLabel: string, rows: TableRow[]): Table {
  return new Table({
    width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
    columnWidths: [TIME_COLUMN_WIDTH, TIME_CONTENT_WIDTH],
    borders: uniformTableBorders(LIGHT_BORDER),
    rows: [headerRow(contentLabel), ...rows],
  });
}
