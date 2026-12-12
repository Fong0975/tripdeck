import type { RowDataPacket } from 'mysql2';

import pool from '../../config/database';
import { createLogger } from '../../logger';

import type { TripAttractionRow } from './shared';

const logger = createLogger('attraction');

/**
 * Returns the trip_day_id for a given attraction.
 *
 * @param attractionId - Attraction to look up.
 * @returns The id of the day the attraction is scheduled on, or null when it
 *   is not scheduled on any day.
 * @throws Error('Attraction not found') when the attraction does not exist.
 */
export async function getDayIdForAttraction(
  attractionId: number,
): Promise<number | null> {
  const [rows] = await pool.execute<TripAttractionRow[]>(
    'SELECT trip_day_id FROM trip_attractions WHERE id = ?',
    [attractionId],
  );
  if (rows.length === 0) {
    logger.warn('Attraction not found', { attractionId });
    throw new Error('Attraction not found');
  }
  return rows[0].trip_day_id;
}

/**
 * Confirms an attraction belongs to the given trip, scheduled or not.
 *
 * @param attractionId - Attraction to check.
 * @param tripId - Trip the attraction must belong to.
 * @returns True when the attraction belongs to the trip.
 */
export async function verifyBelongsToTrip(
  attractionId: number,
  tripId: number,
): Promise<boolean> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    'SELECT id FROM trip_attractions WHERE id = ? AND trip_id = ?',
    [attractionId, tripId],
  );
  return rows.length > 0;
}
