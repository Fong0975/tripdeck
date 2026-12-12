import type { TableRow } from 'docx';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeAttraction, makeConnection, makeDay } from '@/test-utils/fixtures';

import { makeAttractionRow } from './attractionRows';
import { makeDaySchedule } from './dayScheduleTable';
import { makeTimeTable } from './timeTable';
import { makeTransportRow } from './transportRow';

vi.mock('./attractionRows', () => ({ makeAttractionRow: vi.fn() }));
vi.mock('./timeTable', () => ({ makeTimeTable: vi.fn() }));
vi.mock('./transportRow', () => ({ makeTransportRow: vi.fn() }));

const attractions = [1, 2, 3].map(id => makeAttraction({ id }));

beforeEach(() => {
  vi.mocked(makeAttractionRow).mockImplementation(async a => {
    return `spot${a.id}` as unknown as TableRow;
  });
  vi.mocked(makeTransportRow).mockResolvedValue(
    'transport' as unknown as TableRow,
  );
});

describe('makeDaySchedule', () => {
  it('returns nothing for a day without attractions', async () => {
    await expect(makeDaySchedule(makeDay())).resolves.toEqual([]);
    expect(makeTimeTable).not.toHaveBeenCalled();
  });

  it.each([
    {
      description: 'to the next attraction',
      fromAttractionId: 1,
      toAttractionId: 2,
      expected: ['spot1', 'transport', 'spot2', 'spot3'],
    },
    {
      description: 'that skips an attraction',
      fromAttractionId: 1,
      toAttractionId: 3,
      expected: ['spot1', 'spot2', 'spot3'],
    },
    {
      description: 'that points backwards',
      fromAttractionId: 2,
      toAttractionId: 1,
      expected: ['spot1', 'spot2', 'spot3'],
    },
  ])(
    'orders the rows for a connection $description',
    async ({ fromAttractionId, toAttractionId, expected }) => {
      const connections = [
        makeConnection({ fromAttractionId, toAttractionId }),
      ];

      await makeDaySchedule(makeDay({ attractions, connections }));

      expect(makeTimeTable).toHaveBeenCalledWith('行程', expected);
    },
  );
});
