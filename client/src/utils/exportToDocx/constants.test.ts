import { describe, expect, it, vi } from 'vitest';

import {
  ALL_BORDERS,
  CELL_BORDER,
  CODE_SHADING,
  CONTENT_WIDTH_DXA,
  DAY_HEADING_SHADING,
  HALF_WIDTH_PX,
  LIGHT_BORDER,
  OVERVIEW_DAY_SHADING,
  SCHEDULE_IMAGE_WIDTH_PX,
  TABLE_HEADER_SHADING,
  TIME_CONTENT_WIDTH,
  TRANSPORT_IMAGE_WIDTH_PX,
  TRANSPORT_SHADING,
} from './constants';

vi.mock('docx');

describe('layout constants', () => {
  it.each([
    { name: 'CONTENT_WIDTH_DXA', actual: CONTENT_WIDTH_DXA, expected: 9026 },
    { name: 'HALF_WIDTH_PX', actual: HALF_WIDTH_PX, expected: 302 },
    { name: 'TIME_CONTENT_WIDTH', actual: TIME_CONTENT_WIDTH, expected: 7026 },
    {
      name: 'SCHEDULE_IMAGE_WIDTH_PX',
      actual: SCHEDULE_IMAGE_WIDTH_PX,
      expected: 452,
    },
    {
      name: 'TRANSPORT_IMAGE_WIDTH_PX',
      actual: TRANSPORT_IMAGE_WIDTH_PX,
      expected: 585,
    },
  ])('computes $name as $expected', ({ actual, expected }) => {
    expect(actual).toBe(expected);
  });
});

describe('border presets', () => {
  it('reuses the CELL_BORDER reference for every side of ALL_BORDERS', () => {
    expect(ALL_BORDERS.top).toBe(CELL_BORDER);
    expect(ALL_BORDERS.bottom).toBe(CELL_BORDER);
    expect(ALL_BORDERS.left).toBe(CELL_BORDER);
    expect(ALL_BORDERS.right).toBe(CELL_BORDER);
  });

  it.each([
    { name: 'CELL_BORDER', border: CELL_BORDER },
    { name: 'LIGHT_BORDER', border: LIGHT_BORDER },
  ])('sets $name.style from the mocked BorderStyle', ({ border }) => {
    expect(border.style).toBe('single');
  });
});

describe('shading presets', () => {
  // A solid pattern would paint the automatic (black) colour over the fill.
  it.each([
    { name: 'CODE_SHADING', shading: CODE_SHADING },
    { name: 'DAY_HEADING_SHADING', shading: DAY_HEADING_SHADING },
    { name: 'OVERVIEW_DAY_SHADING', shading: OVERVIEW_DAY_SHADING },
    { name: 'TABLE_HEADER_SHADING', shading: TABLE_HEADER_SHADING },
    { name: 'TRANSPORT_SHADING', shading: TRANSPORT_SHADING },
  ])('shows the fill colour of $name', ({ shading }) => {
    expect(shading.type).toBe('clear');
  });
});
