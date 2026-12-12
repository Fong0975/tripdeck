import { describe, expect, it, vi } from 'vitest';

import {
  ALL_BORDERS,
  CELL_BORDER,
  CONTENT_WIDTH_DXA,
  HALF_WIDTH_PX,
  LIGHT_BORDER,
  SCHEDULE_IMAGE_WIDTH_PX,
  TIME_CONTENT_WIDTH,
  TRANSPORT_IMAGE_WIDTH_PX,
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
