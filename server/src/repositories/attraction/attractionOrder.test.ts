import type { UploadedImage } from '@tripdeck/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { db } from '../../test-utils/dbMocks';
import * as imageRepo from '../image';

import { moveToDay, updateOrder } from './attractionOrder';

vi.mock('../../config/database', async () => {
  const { db } = await import('../../test-utils/dbMocks');
  return db.module;
});

const mockConnExecute = db.conn.execute;
const mockConnQuery = db.conn.query;
const mockConnCommit = db.conn.commit;
const mockConnRollback = db.conn.rollback;

const mockDeleteImageFromDisk = vi.fn();
vi.mock('../../storage/imageFiles', () => ({
  deleteImageFromDisk: (...args: unknown[]) => mockDeleteImageFromDisk(...args),
}));

vi.mock('../image', () => ({
  getConnectionImagesBatch: vi.fn(),
}));

describe('attractionOrder', () => {
  beforeEach(() => {
    vi.mocked(imageRepo.getConnectionImagesBatch).mockResolvedValue(new Map());
  });

  describe('updateOrder', () => {
    /** Answers the day-order lock and the connection lookup for one day. */
    function arrangeReorderDb(
      dayIds: number[],
      connectionRows: Record<string, unknown>[] = [],
    ): void {
      mockConnExecute.mockImplementation((sql: string) => {
        if (sql.startsWith('SELECT id FROM trip_attractions')) {
          return Promise.resolve([dayIds.map(id => ({ id }))]);
        }
        if (sql.startsWith('SELECT') && sql.includes('trip_connections')) {
          return Promise.resolve([connectionRows]);
        }
        return Promise.resolve([{ affectedRows: 1 }]);
      });
    }

    function sortOrderWrites(): unknown[][] {
      return mockConnExecute.mock.calls.filter(([sql]) =>
        (sql as string).includes('SET sort_order'),
      );
    }

    it('writes every new position in a single CASE update', async () => {
      arrangeReorderDb([100, 101, 200]);

      const result = await updateOrder(1, 10, [200, 100, 101]);

      expect(result).toBe('reordered');
      expect(sortOrderWrites()).toEqual([
        [
          'UPDATE trip_attractions SET sort_order = CASE id WHEN ? THEN ? WHEN ? THEN ? WHEN ? THEN ? END WHERE trip_day_id = ? AND id IN (?, ?, ?)',
          [200, 0, 100, 1, 101, 2, 10, 200, 100, 101],
        ],
      ]);
      expect(mockConnCommit).toHaveBeenCalled();
    });

    it.each<{ name: string; orderedIds: unknown[] }>([
      { name: 'an attraction is omitted', orderedIds: [100, 101] },
      { name: 'an id is duplicated', orderedIds: [100, 100, 101] },
      { name: 'an id is not in the day', orderedIds: [100, 101, 999] },
      { name: 'there are extra ids', orderedIds: [100, 101, 200, 999] },
      { name: 'an id is not an integer', orderedIds: [100, 101, 200.5] },
      { name: 'an id is a numeric string', orderedIds: [100, 101, '200'] },
      { name: 'an id is not positive', orderedIds: [100, 101, -200] },
      { name: 'the list is empty for a non-empty day', orderedIds: [] },
    ])(
      'returns invalid_order and writes nothing when $name',
      async ({ orderedIds }) => {
        arrangeReorderDb(
          [100, 101, 200],
          [{ id: 1, trip_attraction_id_from: 100, trip_attraction_id_to: 101 }],
        );

        const result = await updateOrder(1, 10, orderedIds);

        expect(result).toBe('invalid_order');
        expect(sortOrderWrites()).toEqual([]);
        expect(mockConnQuery).not.toHaveBeenCalled();
        expect(mockDeleteImageFromDisk).not.toHaveBeenCalled();
      },
    );

    it('accepts an empty list for an empty day without writing any order', async () => {
      arrangeReorderDb([]);

      const result = await updateOrder(1, 10, []);

      expect(result).toBe('reordered');
      expect(sortOrderWrites()).toEqual([]);
      expect(mockConnCommit).toHaveBeenCalled();
    });

    it('reorders the unscheduled list scoped by trip and never touches connections', async () => {
      arrangeReorderDb([300, 301]);

      const result = await updateOrder(5, null, [301, 300]);

      expect(result).toBe('reordered');
      expect(mockConnExecute).toHaveBeenCalledWith(
        'SELECT id FROM trip_attractions WHERE trip_id = ? AND trip_day_id IS NULL ORDER BY sort_order, id FOR UPDATE',
        [5],
      );
      expect(sortOrderWrites()).toEqual([
        [
          'UPDATE trip_attractions SET sort_order = CASE id WHEN ? THEN ? WHEN ? THEN ? END WHERE trip_id = ? AND trip_day_id IS NULL AND id IN (?, ?)',
          [301, 0, 300, 1, 5, 301, 300],
        ],
      ]);
      expect(
        mockConnExecute.mock.calls.some(([sql]) =>
          (sql as string).includes('trip_connections'),
        ),
      ).toBe(false);
      expect(mockConnQuery).not.toHaveBeenCalled();
      expect(mockConnCommit).toHaveBeenCalled();
    });

    it('returns invalid_order for an unscheduled list that does not match', async () => {
      arrangeReorderDb([300, 301]);

      const result = await updateOrder(5, null, [300]);

      expect(result).toBe('invalid_order');
      expect(sortOrderWrites()).toEqual([]);
    });

    it('deletes trip_connections that are no longer adjacent under the new order, and keeps ones that still are', async () => {
      // new order: 200 -> pos0, 100 -> pos1, 101 -> pos2
      arrangeReorderDb(
        [100, 101, 200],
        [
          { id: 1, trip_attraction_id_from: 100, trip_attraction_id_to: 101 }, // still adjacent (1 -> 2)
          { id: 2, trip_attraction_id_from: 200, trip_attraction_id_to: 101 }, // no longer adjacent (0 -> 2)
          { id: 3, trip_attraction_id_from: 999, trip_attraction_id_to: 100 }, // endpoint not in this day
        ],
      );
      vi.mocked(imageRepo.getConnectionImagesBatch).mockResolvedValue(
        new Map([
          [2, [{ id: 20, filename: 'stale-2.jpg', title: 'A' }]],
          [3, [{ id: 30, filename: 'stale-3.jpg', title: 'B' }]],
        ]),
      );

      await updateOrder(1, 10, [200, 100, 101]);

      expect(imageRepo.getConnectionImagesBatch).toHaveBeenCalledWith([2, 3]);
      expect(mockConnQuery).toHaveBeenCalledWith(
        'DELETE FROM trip_connections WHERE id IN (?)',
        [[2, 3]],
      );
      expect(mockConnCommit).toHaveBeenCalled();
      expect(mockConnRollback).not.toHaveBeenCalled();
      expect(mockDeleteImageFromDisk).toHaveBeenCalledWith('stale-2.jpg');
      expect(mockDeleteImageFromDisk).toHaveBeenCalledWith('stale-3.jpg');
    });

    it('does not issue a DELETE when every connection is still adjacent', async () => {
      arrangeReorderDb(
        [100, 101],
        [{ id: 1, trip_attraction_id_from: 100, trip_attraction_id_to: 101 }],
      );

      await updateOrder(1, 10, [100, 101]);

      expect(mockConnExecute).toHaveBeenCalledWith(
        expect.stringContaining('trip_connections'),
        [10],
      );
      expect(mockConnQuery).not.toHaveBeenCalled();
      expect(mockConnCommit).toHaveBeenCalled();
      expect(imageRepo.getConnectionImagesBatch).not.toHaveBeenCalled();
      expect(mockDeleteImageFromDisk).not.toHaveBeenCalled();
    });

    it('does not delete any image file when the transaction is rolled back', async () => {
      arrangeReorderDb(
        [100, 101],
        [{ id: 2, trip_attraction_id_from: 200, trip_attraction_id_to: 101 }],
      );
      vi.mocked(imageRepo.getConnectionImagesBatch).mockResolvedValue(
        new Map([[2, [{ id: 20, filename: 'stale-2.jpg', title: 'A' }]]]),
      );
      mockConnCommit.mockRejectedValueOnce(new Error('commit failed'));

      await expect(updateOrder(1, 10, [100, 101])).rejects.toThrow(
        'commit failed',
      );

      expect(mockConnRollback).toHaveBeenCalled();
      expect(mockDeleteImageFromDisk).not.toHaveBeenCalled();
    });
  });

  describe('moveToDay', () => {
    interface ConnectionRow {
      id: number;
      trip_attraction_id_from: number;
      trip_attraction_id_to: number;
    }

    interface MoveDb {
      /** Day the attraction currently sits in; null when it is unscheduled. */
      attractionDayId: number | null;
      /** True when the attraction is not part of the trip at all. */
      attractionMissing?: boolean;
      targetDayExists: boolean;
      /** Attraction ids per day, in current sort order; key 0 is the unscheduled list. */
      dayOrders: Record<number, number[]>;
      /** Connections per day. */
      connections?: Record<number, ConnectionRow[]>;
    }

    /** Day 10 holds 100, 101, 102; day 20 holds 200, 201. */
    const baseDb: MoveDb = {
      attractionDayId: 10,
      targetDayExists: true,
      dayOrders: { 10: [100, 101, 102], 20: [200, 201] },
    };

    function arrangeDb(state: MoveDb): void {
      mockConnExecute.mockImplementation((sql: string, params: unknown[]) => {
        if (sql.startsWith('SELECT trip_day_id FROM trip_attractions')) {
          return Promise.resolve([
            state.attractionMissing
              ? []
              : [{ trip_day_id: state.attractionDayId }],
          ]);
        }
        if (sql.startsWith('SELECT id FROM trip_days')) {
          return Promise.resolve([
            state.targetDayExists ? [{ id: params[0] }] : [],
          ]);
        }
        if (sql.startsWith('SELECT id FROM trip_attractions')) {
          const key = sql.includes('trip_day_id IS NULL')
            ? 0
            : (params[0] as number);
          const ids = state.dayOrders[key] ?? [];
          return Promise.resolve([ids.map(id => ({ id }))]);
        }
        if (sql.startsWith('SELECT') && sql.includes('trip_connections')) {
          return Promise.resolve([
            state.connections?.[params[0] as number] ?? [],
          ]);
        }
        return Promise.resolve([{ affectedRows: 1 }]);
      });
    }

    /**
     * Attraction ids written via the CASE sort_order update for one day, in
     * order. Params are `[id0, 0, id1, 1, ..., dayId, id0, id1, ...]`.
     */
    function writtenOrder(dayId: number): number[] {
      return mockConnExecute.mock.calls
        .filter(([sql]) => (sql as string).includes('SET sort_order'))
        .map(([, params]) => params as number[])
        .filter(params => params[((params.length - 1) / 3) * 2] === dayId)
        .flatMap(params => params.slice(((params.length - 1) / 3) * 2 + 1));
    }

    /** Same as `writtenOrder`, for the trip's unscheduled list. */
    function writtenUnscheduledOrder(): number[] {
      return mockConnExecute.mock.calls
        .filter(
          ([sql]) =>
            (sql as string).includes('SET sort_order') &&
            (sql as string).includes('trip_day_id IS NULL'),
        )
        .map(([, params]) => params as number[])
        .flatMap(params => params.slice(((params.length - 1) / 3) * 2 + 1));
    }

    function connectionLookups(): unknown[][] {
      return mockConnExecute.mock.calls.filter(([sql]) =>
        (sql as string).startsWith('SELECT id, trip_attraction_id_from'),
      );
    }

    function dayMoveCalls(): unknown[][] {
      return mockConnExecute.mock.calls.filter(([sql]) =>
        (sql as string).includes('SET trip_day_id'),
      );
    }

    it.each([
      {
        name: 'inserts at the given index in another day and renumbers both days',
        targetDayId: 20,
        targetIndex: 1,
        expectedSource: [101, 102],
        expectedTarget: [200, 100, 201],
      },
      {
        name: 'inserts at the start of another day when the index is 0',
        targetDayId: 20,
        targetIndex: 0,
        expectedSource: [101, 102],
        expectedTarget: [100, 200, 201],
      },
      {
        name: 'clamps an index past the end to append to another day',
        targetDayId: 20,
        targetIndex: 99,
        expectedSource: [101, 102],
        expectedTarget: [200, 201, 100],
      },
      {
        name: 'appends to an empty day',
        targetDayId: 30,
        targetIndex: 5,
        expectedSource: [101, 102],
        expectedTarget: [100],
      },
    ])(
      '$name',
      async ({ targetDayId, targetIndex, expectedSource, expectedTarget }) => {
        arrangeDb(baseDb);

        const result = await moveToDay(1, 100, targetDayId, targetIndex);

        expect(result).toBe('moved');
        expect(dayMoveCalls()).toEqual([
          [expect.any(String), [targetDayId, 100]],
        ]);
        expect(writtenOrder(10)).toEqual(expectedSource);
        expect(writtenOrder(targetDayId)).toEqual(expectedTarget);
        expect(mockConnCommit).toHaveBeenCalled();
      },
    );

    it('treats a move within the same day as a reorder', async () => {
      arrangeDb(baseDb);

      const result = await moveToDay(1, 100, 10, 2);

      expect(result).toBe('moved');
      expect(dayMoveCalls()).toEqual([]);
      expect(writtenOrder(10)).toEqual([101, 102, 100]);
      expect(mockConnCommit).toHaveBeenCalled();
    });

    it.each([
      {
        name: 'the attraction is not in the trip',
        state: { ...baseDb, attractionMissing: true },
        expected: 'attraction_not_found',
      },
      {
        name: 'the target day is not in the trip',
        state: { ...baseDb, targetDayExists: false },
        expected: 'day_not_found',
      },
    ])('returns $expected when $name', async ({ state, expected }) => {
      arrangeDb(state);

      const result = await moveToDay(1, 100, 20, 0);

      expect(result).toBe(expected);
      expect(dayMoveCalls()).toEqual([]);
      expect(writtenOrder(10)).toEqual([]);
      expect(writtenOrder(20)).toEqual([]);
      expect(mockConnQuery).not.toHaveBeenCalled();
    });

    it('moves an attraction out of a day into the unscheduled list without connection work for that list', async () => {
      arrangeDb({
        ...baseDb,
        dayOrders: { 0: [300, 301], 10: [100, 101, 102] },
      });

      const result = await moveToDay(1, 100, null, 1);

      expect(result).toBe('moved');
      expect(dayMoveCalls()).toEqual([[expect.any(String), [null, 100]]]);
      expect(writtenOrder(10)).toEqual([101, 102]);
      expect(writtenUnscheduledOrder()).toEqual([300, 100, 301]);
      expect(connectionLookups()).toEqual([[expect.any(String), [10]]]);
      expect(mockConnExecute).not.toHaveBeenCalledWith(
        'SELECT id FROM trip_days WHERE id = ? AND trip_id = ? FOR UPDATE',
        expect.anything(),
      );
    });

    it('schedules an unscheduled attraction on a day, cleaning only the day connections', async () => {
      arrangeDb({
        attractionDayId: null,
        targetDayExists: true,
        dayOrders: { 0: [100, 300], 10: [101, 102] },
        connections: {
          10: [
            { id: 4, trip_attraction_id_from: 101, trip_attraction_id_to: 102 },
          ],
        },
      });

      const result = await moveToDay(1, 100, 10, 1);

      expect(result).toBe('moved');
      expect(dayMoveCalls()).toEqual([[expect.any(String), [10, 100]]]);
      expect(writtenUnscheduledOrder()).toEqual([300]);
      expect(writtenOrder(10)).toEqual([101, 100, 102]);
      expect(connectionLookups()).toEqual([[expect.any(String), [10]]]);
      expect(mockConnQuery).toHaveBeenCalledWith(
        'DELETE FROM trip_connections WHERE id IN (?)',
        [[4]],
      );
    });

    it('treats a move within the unscheduled list as a reorder', async () => {
      arrangeDb({
        attractionDayId: null,
        targetDayExists: true,
        dayOrders: { 0: [100, 300, 301] },
      });

      const result = await moveToDay(1, 100, null, 2);

      expect(result).toBe('moved');
      expect(dayMoveCalls()).toEqual([]);
      expect(writtenUnscheduledOrder()).toEqual([300, 301, 100]);
      expect(connectionLookups()).toEqual([]);
    });

    it('deletes connections broken in both days and unlinks their images after commit', async () => {
      arrangeDb({
        ...baseDb,
        connections: {
          10: [
            // touches the moved attraction -> stale
            { id: 1, trip_attraction_id_from: 100, trip_attraction_id_to: 101 },
            // still adjacent in [101, 102] -> kept
            { id: 2, trip_attraction_id_from: 101, trip_attraction_id_to: 102 },
          ],
          20: [
            // split by the insert at index 1 -> stale
            { id: 3, trip_attraction_id_from: 200, trip_attraction_id_to: 201 },
          ],
        },
      });
      vi.mocked(imageRepo.getConnectionImagesBatch).mockImplementation(ids =>
        Promise.resolve(
          new Map<number, UploadedImage[]>(
            ids.map(id => [
              id,
              [{ id: id * 10, filename: `conn-${id}.jpg`, title: '' }],
            ]),
          ),
        ),
      );
      const callOrder: string[] = [];
      mockConnCommit.mockImplementationOnce(() => {
        callOrder.push('commit');
        return Promise.resolve();
      });
      mockDeleteImageFromDisk.mockImplementation((name: string) => {
        callOrder.push(name);
      });

      await moveToDay(1, 100, 20, 1);

      expect(mockConnQuery).toHaveBeenCalledWith(
        'DELETE FROM trip_connections WHERE id IN (?)',
        [[1]],
      );
      expect(mockConnQuery).toHaveBeenCalledWith(
        'DELETE FROM trip_connections WHERE id IN (?)',
        [[3]],
      );
      expect(callOrder).toEqual(['commit', 'conn-1.jpg', 'conn-3.jpg']);
    });

    it('rolls back and keeps image files when the transaction fails', async () => {
      arrangeDb({
        ...baseDb,
        connections: {
          10: [
            { id: 1, trip_attraction_id_from: 100, trip_attraction_id_to: 101 },
          ],
        },
      });
      vi.mocked(imageRepo.getConnectionImagesBatch).mockResolvedValue(
        new Map([[1, [{ id: 10, filename: 'conn-1.jpg', title: '' }]]]),
      );
      mockConnCommit.mockRejectedValueOnce(new Error('commit failed'));

      await expect(moveToDay(1, 100, 20, 0)).rejects.toThrow('commit failed');

      expect(mockConnRollback).toHaveBeenCalled();
      expect(mockDeleteImageFromDisk).not.toHaveBeenCalled();
    });
  });
});
