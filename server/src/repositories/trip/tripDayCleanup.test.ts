import type { PoolConnection } from 'mysql2/promise';
import { describe, expect, it } from 'vitest';

import { createDbMock, routeSql } from '../../test-utils/dbMocks';

import { deleteTripDaysWithContents } from './tripDayCleanup';

type Call = [string, unknown[]];

/** Builds a connection answering the cleanup's SELECTs with the given rows. */
function setup(options: {
  imageRows?: { filename: string }[];
  attractionIds?: number[];
  nextOrder?: number;
}) {
  const { conn } = createDbMock();
  routeSql(
    conn.execute,
    [
      ['SELECT filename', [options.imageRows ?? []]],
      ['SELECT ta.id', [(options.attractionIds ?? []).map(id => ({ id }))]],
      ['SELECT id FROM trips', [[]]],
      ['SELECT COALESCE', [[{ next_order: options.nextOrder ?? 0 }]]],
    ],
    [{ affectedRows: 1 }],
  );
  return conn;
}

const startsWith = (sql: string, prefix: string) =>
  sql.trim().startsWith(prefix);

describe('deleteTripDaysWithContents', () => {
  it('issues no queries when there are no days to remove', async () => {
    const conn = setup({});

    const filenames = await deleteTripDaysWithContents(
      conn as unknown as PoolConnection,
      10,
      [],
    );

    expect(filenames).toEqual([]);
    expect(conn.execute).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: 'one day',
      dayIds: [404],
      imageRows: [{ filename: 'day404.jpg' }],
      imageParams: [404, 404, 404, 404],
      connectionParams: [404, 404, 404],
    },
    {
      name: 'several days batched into each statement',
      dayIds: [404, 405],
      imageRows: [{ filename: 'conn9.jpg' }, { filename: 'day405.jpg' }],
      imageParams: [404, 405, 404, 405, 404, 405, 404, 405],
      connectionParams: [404, 405, 404, 405, 404, 405],
    },
  ])(
    'deletes connections and days but keeps attractions for $name',
    async ({ dayIds, imageRows, imageParams, connectionParams }) => {
      const conn = setup({ imageRows });

      const filenames = await deleteTripDaysWithContents(
        conn as unknown as PoolConnection,
        10,
        dayIds,
      );

      expect(filenames).toEqual(imageRows.map(row => row.filename));
      const calls = conn.execute.mock.calls as Call[];
      const image = calls.find(([sql]) => startsWith(sql, 'SELECT filename'));
      expect(image?.[0]).not.toContain('trip_attraction_images');
      expect(image?.[1]).toEqual(imageParams);
      const connectionDelete = calls.find(([sql]) =>
        startsWith(sql, 'DELETE FROM trip_connections'),
      );
      expect(connectionDelete?.[1]).toEqual(connectionParams);
      expect(
        calls.some(([sql]) => startsWith(sql, 'DELETE FROM trip_attractions')),
      ).toBe(false);
      const dayDelete = calls.find(([sql]) =>
        startsWith(sql, 'DELETE FROM trip_days'),
      );
      expect(dayDelete?.[1]).toEqual(dayIds);
    },
  );

  it.each([
    {
      name: 'appends after the existing unscheduled attractions',
      attractionIds: [31, 32, 33],
      nextOrder: 4,
      expectedUpdates: [
        [4, 31],
        [5, 32],
        [6, 33],
      ],
    },
    {
      name: 'starts at 0 when nothing is unscheduled yet',
      attractionIds: [7],
      nextOrder: 0,
      expectedUpdates: [[0, 7]],
    },
    {
      name: 'updates nothing when the days hold no attractions',
      attractionIds: [],
      nextOrder: 3,
      expectedUpdates: [],
    },
  ])('$name', async ({ attractionIds, nextOrder, expectedUpdates }) => {
    const conn = setup({ attractionIds, nextOrder });

    await deleteTripDaysWithContents(
      conn as unknown as PoolConnection,
      10,
      [1, 2],
    );

    const calls = conn.execute.mock.calls as Call[];
    const select = calls.find(([sql]) => startsWith(sql, 'SELECT ta.id'));
    expect(select?.[0]).toContain('ORDER BY td.date, ta.sort_order');
    expect(select?.[1]).toEqual([1, 2]);
    expect(calls.some(([sql]) => startsWith(sql, 'SELECT id FROM trips'))).toBe(
      true,
    );
    const updates = calls.filter(([sql]) =>
      startsWith(sql, 'UPDATE trip_attractions SET trip_day_id = NULL'),
    );
    expect(updates.map(([, params]) => params)).toEqual(expectedUpdates);
  });

  it('unschedules attractions after deleting connections and before deleting days', async () => {
    const conn = setup({ attractionIds: [5] });

    await deleteTripDaysWithContents(
      conn as unknown as PoolConnection,
      10,
      [7],
    );

    const sqls = (conn.execute.mock.calls as Call[]).map(([sql]) => sql);
    const indexOf = (prefix: string) =>
      sqls.findIndex(sql => startsWith(sql, prefix));
    expect(indexOf('DELETE FROM trip_connections')).toBeLessThan(
      indexOf('UPDATE trip_attractions SET trip_day_id = NULL'),
    );
    expect(
      indexOf('UPDATE trip_attractions SET trip_day_id = NULL'),
    ).toBeLessThan(indexOf('DELETE FROM trip_days'));
  });

  it('references removed-day attractions when deleting connections', async () => {
    const conn = setup({});

    await deleteTripDaysWithContents(
      conn as unknown as PoolConnection,
      10,
      [7],
    );

    const connectionDelete = conn.execute.mock.calls.find(([sql]) =>
      (sql as string).startsWith('DELETE FROM trip_connections'),
    );
    expect(connectionDelete?.[0]).toContain('trip_attraction_id_from IN');
    expect(connectionDelete?.[0]).toContain('trip_attraction_id_to IN');
  });
});
