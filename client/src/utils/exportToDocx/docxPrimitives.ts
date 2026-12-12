import {
  type IBorderOptions,
  type IRunOptions,
  type ITableCellOptions,
  TableCell,
  TextRun,
  WidthType,
} from 'docx';

import { CELL_MARGIN_X, FONT } from './constants';

/** Vertical padding (twips) inside a {@link paddedCell}. */
const CELL_MARGIN_Y = 60;

/**
 * Builds a text run in the document body font.
 *
 * @param value - The run's text.
 * @param options - Extra run formatting (bold, size, style, …); the font is
 *   always forced to {@link FONT}.
 */
export function textRun(
  value: string,
  options: Omit<IRunOptions, 'text' | 'font'> = {},
): TextRun {
  return new TextRun({ text: value, ...options, font: FONT });
}

interface PaddedCellOptions {
  /** Cell width in twips (DXA). */
  width: number;
  children: ITableCellOptions['children'];
  columnSpan?: number;
  shading?: ITableCellOptions['shading'];
}

/**
 * Builds a fixed-width table cell with the standard padding; borders come from
 * the table.
 *
 * @param options - Width, content, and optional column span and background.
 */
export function paddedCell({
  width,
  children,
  columnSpan,
  shading,
}: PaddedCellOptions): TableCell {
  return new TableCell({
    ...(columnSpan === undefined ? {} : { columnSpan }),
    ...(shading === undefined ? {} : { shading }),
    width: { size: width, type: WidthType.DXA },
    margins: {
      top: CELL_MARGIN_Y,
      bottom: CELL_MARGIN_Y,
      left: CELL_MARGIN_X,
      right: CELL_MARGIN_X,
    },
    children,
  });
}

/**
 * Table-level border options that draw the same border on the outer edges and
 * between every row and column.
 *
 * @param border - The border to apply everywhere.
 */
export function uniformTableBorders(border: IBorderOptions) {
  return {
    top: border,
    bottom: border,
    left: border,
    right: border,
    insideHorizontal: border,
    insideVertical: border,
  };
}
