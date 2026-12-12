import { describe, expect, it, vi } from 'vitest';

import { rows, textRuns, type MockNode } from '@/test-utils/docx';
import { makeAttraction, makeDay } from '@/test-utils/fixtures';

import { makeOverviewSection } from './overviewSection';

vi.mock('docx');

/** The first run or link of a row's cell. */
function cellContent(row: MockNode, index: number): MockNode {
  return row.options.children[index].options.children[0].options.children[0];
}

describe('makeOverviewSection', () => {
  it('returns nothing for a trip without days', () => {
    expect(makeOverviewSection([])).toEqual([]);
  });

  it('lists each day and its attractions under a repeating header', () => {
    const day = makeDay({
      id: 2,
      day: 1,
      date: '2026-09-10',
      attractions: [
        makeAttraction({
          id: 5,
          name: '熱田神宮',
          startTime: '09:00',
          endTime: '10:00',
        }),
      ],
    });

    const [, table] = makeOverviewSection([day]);
    const [header, dayRow, attractionRow] = rows(table);

    expect(header.options.tableHeader).toBe(true);
    expect(cellContent(dayRow, 0)).toMatchObject({
      type: 'InternalHyperlink',
      options: { anchor: 'day_2' },
    });
    expect(cellContent(attractionRow, 1)).toMatchObject({
      type: 'InternalHyperlink',
      options: { anchor: 'spot_5' },
    });
    expect(textRuns()).toEqual(
      expect.arrayContaining(['行程總覽', '09:00 – 10:00', '熱田神宮']),
    );
  });
});
