import type { UpdateDayBody } from '@tripdeck/shared';

import pool from '../../config/database';
import { withTransaction } from '../../utils/withTransaction';

import { toDateString } from './helpers';
import { TripDayRow } from './types';

/** Finds a day only if it belongs to the given trip. */
export async function findDayByIdAndTripId(
  tripId: number,
  dayId: number,
): Promise<{ id: number; day: number; date: string } | null> {
  const [rows] = await pool.execute<TripDayRow[]>(
    'SELECT * FROM trip_days WHERE id = ? AND trip_id = ?',
    [dayId, tripId],
  );
  if (rows.length === 0) {
    return null;
  }
  return {
    id: rows[0].id,
    day: rows[0].day,
    date: toDateString(rows[0].date),
  };
}

/**
 * Replaces a day's notes and locations in one transaction, so a failure
 * leaves both untouched. The notes are written first: that row lock
 * serialises concurrent saves of the same day.
 *
 * @param dayId - Day to update.
 * @param data - New notes and location names; names are stored as given.
 */
export async function updateDay(
  dayId: number,
  { notes, locations }: UpdateDayBody,
): Promise<void> {
  await withTransaction(async conn => {
    await conn.execute('UPDATE trip_days SET notes = ? WHERE id = ?', [
      notes,
      dayId,
    ]);
    await conn.execute('DELETE FROM trip_day_locations WHERE trip_day_id = ?', [
      dayId,
    ]);
    for (const [sortOrder, name] of locations.entries()) {
      await conn.execute(
        'INSERT INTO trip_day_locations (trip_day_id, name, sort_order) VALUES (?, ?, ?)',
        [dayId, name, sortOrder],
      );
    }
  });
}
