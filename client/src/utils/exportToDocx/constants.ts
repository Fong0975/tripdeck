import { BorderStyle, ShadingType } from 'docx';

// ---------------------------------------------------------------------------
// Layout constants
// ---------------------------------------------------------------------------

// A4 content width: 210mm - 2×25.4mm margins = 159.2mm ≈ 9026 twips
export const CONTENT_WIDTH_DXA = 9026;

// Image sizing (pixels at 96 dpi — docx.js converts internally)
export const CONTENT_WIDTH_PX = 602;
export const HALF_WIDTH_PX = Math.ceil(CONTENT_WIDTH_PX / 2) + 1;

export const FONT = 'Microsoft JhengHei';
export const MONO_FONT = 'Consolas';

// "time | content" tables: narrow time column, the content takes the rest
export const TIME_COLUMN_WIDTH = 2000;
export const TIME_CONTENT_WIDTH = CONTENT_WIDTH_DXA - TIME_COLUMN_WIDTH;

// Horizontal padding (twips) inside the cells of those tables
export const CELL_MARGIN_X = 120;

/** Width in pixels of a picture that fills a cell of `width` twips. */
const imageWidthIn = (width: number) =>
  Math.floor((width - CELL_MARGIN_X * 2) / 15);

export const SCHEDULE_IMAGE_WIDTH_PX = imageWidthIn(TIME_CONTENT_WIDTH);
export const TRANSPORT_IMAGE_WIDTH_PX = imageWidthIn(CONTENT_WIDTH_DXA);

export const COLORS = {
  ink: '111827',
  muted: '6B7280',
  primary: '1D4ED8',
  onPrimary: 'FFFFFF',
} as const;

// Markdown heading depth (1-6) -> docx half-point size. Capped at the body size
// so that headings in notes stay below the schedule's own names and labels.
export const HEADING_SIZES = [24, 24, 22, 22, 22, 22] as const;

// ---------------------------------------------------------------------------
// Border presets
// ---------------------------------------------------------------------------

export const CELL_BORDER = {
  style: BorderStyle.SINGLE,
  size: 6,
  color: '000000',
  space: 0,
} as const;

export const LIGHT_BORDER = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: 'D1D5DB',
  space: 0,
} as const;

/** Rule under a label such as 「附近景點」. */
export const SECTION_LABEL_BORDER = {
  style: BorderStyle.SINGLE,
  size: 8,
  color: 'BFDBFE',
  space: 2,
} as const;

// CLEAR shows `fill`; SOLID would paint the pattern colour over it instead.
export const DAY_HEADING_SHADING = {
  type: ShadingType.CLEAR,
  fill: COLORS.primary,
  color: 'auto',
} as const;

export const OVERVIEW_DAY_SHADING = {
  type: ShadingType.CLEAR,
  fill: 'DBEAFE',
  color: 'auto',
} as const;

export const TABLE_HEADER_FILL = {
  type: ShadingType.CLEAR,
  fill: 'F3F4F6',
  color: 'auto',
} as const;

export const TRANSPORT_SHADING = {
  type: ShadingType.CLEAR,
  fill: 'EFF6FF',
  color: 'auto',
} as const;

export const ALL_BORDERS = {
  top: CELL_BORDER,
  bottom: CELL_BORDER,
  left: CELL_BORDER,
  right: CELL_BORDER,
} as const;

// ---------------------------------------------------------------------------
// Markdown rendering presets
// ---------------------------------------------------------------------------

export const HR_BORDER = {
  style: BorderStyle.SINGLE,
  size: 6,
  color: 'CCCCCC',
  space: 1,
} as const;

export const QUOTE_BORDER = {
  style: BorderStyle.SINGLE,
  size: 12,
  color: 'D1D5DB',
  space: 8,
} as const;

export const CODE_SHADING = {
  type: ShadingType.SOLID,
  fill: 'F5F5F5',
  color: 'auto',
} as const;

export const TABLE_HEADER_SHADING = {
  type: ShadingType.SOLID,
  fill: 'F3F4F6',
  color: 'auto',
} as const;

// Indentation step (twips) applied per nesting level inside lists/quotes
export const INDENT_STEP = 360;
