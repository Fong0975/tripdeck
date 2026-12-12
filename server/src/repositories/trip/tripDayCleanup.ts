import type { RowDataPacket } from 'mysql2';
import type { PoolConnection } from 'mysql2/promise';

import { placeholders } from '../../utils/sql';
import { nextSortOrderInUnscheduled } from '../shared/daySortOrder';

interface ImageFilenameRow extends RowDataPacket {
  filename: string;
}

interface IdRow extends RowDataPacket {
  id: number;
}

/**
 * Moves every attraction of the given days to the end of the trip's
 * unscheduled list, keeping their day-by-day order.
 *
 * @param conn - Connection with an open transaction.
 * @param tripId - Trip owning the days.
 * @param dayIds - Non-empty list of day ids being removed.
 */
async function unscheduleAttractions(
  conn: PoolConnection,
  tripId: number,
  dayIds: number[],
): Promise<void> {
  const [rows] = await conn.execute<IdRow[]>(
    `SELECT ta.id FROM trip_attractions ta
     JOIN trip_days td ON td.id = ta.trip_day_id
     WHERE ta.trip_day_id IN (${placeholders(dayIds.length)})
     ORDER BY td.date, ta.sort_order, ta.id`,
    dayIds,
  );
  const firstOrder = await nextSortOrderInUnscheduled(conn, tripId);
  for (let i = 0; i < rows.length; i++) {
    await conn.execute(
      'UPDATE trip_attractions SET trip_day_id = NULL, sort_order = ? WHERE id = ?',
      [firstOrder + i, rows[i].id],
    );
  }
}

/**
 * Deletes the given trip days and everything that hangs off them, using only
 * `conn` so the whole cleanup is part of the caller's transaction:
 *  - every trip_connections row on those days, or touching an attraction on
 *    those days (their trip_connection_images rows cascade);
 *  - the attractions on those days are kept: they move to the end of the
 *    trip's unscheduled list, with their websites and images;
 *  - the trip_days rows themselves (trip_day_images and trip_day_locations
 *    rows cascade).
 *
 * Connections must go first because their attraction foreign keys have no
 * ON DELETE clause and the connection filter below relies on the
 * attractions still being on those days.
 *
 * Image files on disk are deliberately not touched here: the caller must
 * unlink the returned filenames only after the transaction commits, so a
 * rollback never leaves rows pointing at missing files.
 *
 * @param conn - Connection with an open transaction.
 * @param tripId - Trip owning the days.
 * @param dayIds - trip_days ids to remove.
 * @returns Filenames of every image whose row was removed (attraction images
 *   are not among them).
 */
export async function deleteTripDaysWithContents(
  conn: PoolConnection,
  tripId: number,
  dayIds: number[],
): Promise<string[]> {
  if (dayIds.length === 0) {
    return [];
  }

  const ph = placeholders(dayIds.length);
  const attractionIdsSql = `SELECT id FROM trip_attractions WHERE trip_day_id IN (${ph})`;
  const connectionFilterSql = `trip_day_id IN (${ph})
       OR trip_attraction_id_from IN (${attractionIdsSql})
       OR trip_attraction_id_to IN (${attractionIdsSql})`;
  const connectionFilterParams = [...dayIds, ...dayIds, ...dayIds];

  const [imageRows] = await conn.execute<ImageFilenameRow[]>(
    `SELECT filename FROM trip_day_images WHERE trip_day_id IN (${ph})
     UNION ALL
     SELECT filename FROM trip_connection_images
       WHERE trip_connection_id IN (
         SELECT id FROM trip_connections WHERE ${connectionFilterSql}
       )`,
    [...dayIds, ...connectionFilterParams],
  );

  await conn.execute(
    `DELETE FROM trip_connections WHERE ${connectionFilterSql}`,
    connectionFilterParams,
  );
  await unscheduleAttractions(conn, tripId, dayIds);
  await conn.execute(`DELETE FROM trip_days WHERE id IN (${ph})`, dayIds);

  return imageRows.map(row => row.filename);
}
