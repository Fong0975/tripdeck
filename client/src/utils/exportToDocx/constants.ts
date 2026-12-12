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

// Overview table: narrow time column, the name takes the rest
export const OVERVIEW_TIME_WIDTH = 2000;

export const COLORS = {
  ink: '111827',
  muted: '6B7280',
  primary: '1D4ED8',
  onPrimary: 'FFFFFF',
} as const;

// Markdown heading depth (1-6) -> docx half-point size
export const HEADING_SIZES = [28, 26, 24, 24, 22, 22] as const;

// Attraction table: 4 equal columns [25% | 25% | 25% | 25%]
export const COL_W = Math.round(CONTENT_WIDTH_DXA / 4); // 2257 — single column
export const COL_2L = COL_W * 2; // 4514 — left 2 cols (time)
export const COL_2R = CONTENT_WIDTH_DXA - COL_2L; // 4512 — right 2 cols (maps)
export const COL_3R = CONTENT_WIDTH_DXA - COL_W; // 6769 — right 3 cols (value)

// ---------------------------------------------------------------------------
// Border presets
// ---------------------------------------------------------------------------

export const NO_BORDER = {
  style: BorderStyle.NONE,
  size: 0,
  color: 'auto',
  space: 0,
} as const;

export const CELL_BORDER = {
  style: BorderStyle.SINGLE,
  size: 6,
  color: '000000',
  space: 0,
} as const;

export const TRANSPORT_BORDER = {
  style: BorderStyle.SINGLE,
  size: 18,
  color: '60A5FA',
  space: 0,
} as const;

export const LIGHT_BORDER = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: 'D1D5DB',
  space: 0,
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
