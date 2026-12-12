import { describe, expect, it, vi } from 'vitest';

import { textRun as expectedTextRun } from '@/test-utils/docx';

import { CELL_BORDER, LIGHT_BORDER } from './constants';
import { paddedCell, textRun, uniformTableBorders } from './docxPrimitives';

vi.mock('docx');

describe('textRun', () => {
  it.each([
    { description: 'plain text', options: undefined, extra: {} },
    {
      description: 'extra formatting',
      options: { bold: true, size: 20 },
      extra: { bold: true, size: 20 },
    },
    {
      description: 'a hyperlink style',
      options: { style: 'Hyperlink' },
      extra: { style: 'Hyperlink' },
    },
  ])('builds a body-font run with $description', ({ options, extra }) => {
    expect(textRun('文字', options)).toEqual(expectedTextRun('文字', extra));
  });
});

describe('paddedCell', () => {
  const children = [{ type: 'Paragraph', options: { children: [] } }];
  const shading = { fill: 'FFFFFF' };

  it.each([
    { description: 'plain', options: {} },
    { description: 'spanned', options: { columnSpan: 2 } },
    { description: 'shaded', options: { shading } },
  ])('builds a $description padded DXA cell', ({ options }) => {
    expect(
      paddedCell({ width: 1234, children: children as never, ...options }),
    ).toEqual({
      type: 'TableCell',
      options: {
        ...options,
        width: { size: 1234, type: 'dxa' },
        margins: { top: 60, bottom: 60, left: 120, right: 120 },
        children,
      },
    });
  });
});

describe('uniformTableBorders', () => {
  it.each([
    { description: 'cell', border: CELL_BORDER },
    { description: 'light', border: LIGHT_BORDER },
  ])('applies the $description border to every edge', ({ border }) => {
    expect(uniformTableBorders(border)).toEqual({
      top: border,
      bottom: border,
      left: border,
      right: border,
      insideHorizontal: border,
      insideVertical: border,
    });
  });
});
