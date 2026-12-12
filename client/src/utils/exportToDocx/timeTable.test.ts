import type { TableRow } from 'docx';
import { describe, expect, it, vi } from 'vitest';

import { rows, textRuns } from '@/test-utils/docx';

import { TIME_COLUMN_WIDTH, TIME_CONTENT_WIDTH } from './constants';
import { makeTimeTable } from './timeTable';

vi.mock('docx');

describe('makeTimeTable', () => {
  it('puts a repeating header row above the body rows', () => {
    const body = { type: 'TableRow', options: {} };

    const table = makeTimeTable('行程', [body as unknown as TableRow]);

    expect(table).toMatchObject({
      options: { columnWidths: [TIME_COLUMN_WIDTH, TIME_CONTENT_WIDTH] },
    });
    expect(rows(table)[0].options.tableHeader).toBe(true);
    expect(rows(table)[1]).toBe(body);
    expect(textRuns()).toEqual(['時間', '行程']);
  });
});
