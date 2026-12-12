import type {
  Attraction,
  CreateAttractionBody,
  UpdateAttractionBody,
} from '@tripdeck/shared';
import type { ResultSetHeader } from 'mysql2';

import pool from '../../config/database';
import { createLogger } from '../../logger';
import { deleteImageFromDisk } from '../../storage/imageFiles';
import { withTransaction } from '../../utils/withTransaction';
import * as connectionRepo from '../connection';
import * as imageRepo from '../image';
import { nextAttractionSortOrder } from '../shared/daySortOrder';

import {
  getWebsites,
  insertWebsites,
  toAttractionResponse,
  TripAttractionRow,
  TripConnectionIdRow,
} from './shared';

const logger = createLogger('attraction');

/**
 * Appends an attraction to the given day, or to the trip's unscheduled list
 * when `dayId` is null.
 * sort_order is one past the list's highest (computed under a lock on the
 * day or trip row) so the new item appears last without colliding with an
 * existing one.
 *
 * @param tripId - Trip the attraction belongs to.
 * @param dayId - Day to append to, or null to leave it unscheduled.
 * @param data - New attraction fields.
 * @returns The created attraction (without images or coordinates).
 */
export async function create(
  tripId: number,
  dayId: number | null,
  data: CreateAttractionBody,
): Promise<Attraction> {
  const websites = data.referenceWebsites ?? [];
  try {
    return await withTransaction(async conn => {
      const sortOrder = await nextAttractionSortOrder(conn, tripId, dayId);

      const [result] = await conn.execute<ResultSetHeader>(
        `INSERT INTO trip_attractions
           (trip_id, trip_day_id, name, google_map_url, notes, nearby_attractions, start_time, end_time, sort_order,
            category_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          tripId,
          dayId,
          data.name,
          data.googleMapUrl ?? null,
          data.notes ?? null,
          data.nearbyAttractions ?? null,
          data.startTime ?? null,
          data.endTime ?? null,
          sortOrder,
          data.categoryId ?? null,
        ],
      );
      const attractionId = result.insertId;
      await insertWebsites(conn, attractionId, websites);

      return {
        id: attractionId,
        name: data.name,
        categoryId: data.categoryId ?? null,
        googleMapUrl: data.googleMapUrl ?? null,
        notes: data.notes ?? null,
        nearbyAttractions: data.nearbyAttractions ?? null,
        startTime: data.startTime ?? null,
        endTime: data.endTime ?? null,
        referenceWebsites: websites,
        images: [],
        sortOrder,
        latitude: null,
        longitude: null,
        geoSource: null,
      };
    });
  } catch (err) {
    logger.error(
      'Failed to create attraction, rolled back',
      { tripId, dayId, name: data.name },
      err,
    );
    throw err;
  }
}

/**
 * Performs a partial update. Only fields present in data are changed.
 * When referenceWebsites is provided, the old set is replaced entirely.
 */
export async function update(
  attractionId: number,
  data: UpdateAttractionBody,
): Promise<Attraction | null> {
  const [rows] = await pool.execute<TripAttractionRow[]>(
    'SELECT * FROM trip_attractions WHERE id = ?',
    [attractionId],
  );
  if (rows.length === 0) {
    logger.warn('Cannot update attraction: not found', { attractionId });
    return null;
  }

  const cur = rows[0];
  try {
    await withTransaction(async conn => {
      const nextName = data.name ?? cur.name;
      const nextGoogleMapUrl =
        'googleMapUrl' in data
          ? (data.googleMapUrl ?? null)
          : cur.google_map_url;

      await conn.execute(
        `UPDATE trip_attractions
         SET name = ?, google_map_url = ?, notes = ?, nearby_attractions = ?,
             start_time = ?, end_time = ?, category_id = ?
         WHERE id = ?`,
        [
          nextName,
          nextGoogleMapUrl,
          'notes' in data ? (data.notes ?? null) : cur.notes,
          'nearbyAttractions' in data
            ? (data.nearbyAttractions ?? null)
            : cur.nearby_attractions,
          'startTime' in data ? (data.startTime ?? null) : cur.start_time,
          'endTime' in data ? (data.endTime ?? null) : cur.end_time,
          'categoryId' in data ? (data.categoryId ?? null) : cur.category_id,
          attractionId,
        ],
      );

      if (nextName !== cur.name || nextGoogleMapUrl !== cur.google_map_url) {
        await conn.execute(
          `UPDATE trip_attractions
           SET latitude = NULL, longitude = NULL, geo_source = NULL, geo_key = NULL
           WHERE id = ?`,
          [attractionId],
        );
      }

      if (
        'referenceWebsites' in data &&
        Array.isArray(data.referenceWebsites)
      ) {
        await conn.execute(
          'DELETE FROM trip_attraction_websites WHERE trip_attraction_id = ?',
          [attractionId],
        );
        await insertWebsites(conn, attractionId, data.referenceWebsites);
      }
    });
  } catch (err) {
    logger.error(
      'Failed to update attraction, rolled back',
      { attractionId, fields: Object.keys(data) },
      err,
    );
    throw err;
  }

  const [updatedRows] = await pool.execute<TripAttractionRow[]>(
    'SELECT * FROM trip_attractions WHERE id = ?',
    [attractionId],
  );
  const [websites, images] = await Promise.all([
    getWebsites(attractionId),
    imageRepo.getAttractionImages(attractionId),
  ]);
  return toAttractionResponse(updatedRows[0], websites, images);
}

/**
 * Deletes an attraction. Any trip_connections referencing it as either
 * endpoint are deleted first (via connectionRepository, which also cleans up
 * their images) since the trip_connections foreign keys have no ON DELETE
 * clause and would otherwise reject the delete with a constraint violation.
 */
export async function deleteById(attractionId: number): Promise<boolean> {
  const [connectionRows] = await pool.execute<TripConnectionIdRow[]>(
    'SELECT id FROM trip_connections WHERE trip_attraction_id_from = ? OR trip_attraction_id_to = ?',
    [attractionId, attractionId],
  );
  for (const row of connectionRows) {
    await connectionRepo.deleteById(row.id);
  }

  const images = await imageRepo.getAttractionImages(attractionId);
  const [result] = await pool.execute<ResultSetHeader>(
    'DELETE FROM trip_attractions WHERE id = ?',
    [attractionId],
  );
  if (result.affectedRows > 0) {
    for (const img of images) {
      deleteImageFromDisk(img.filename);
    }
    logger.debug('Attraction deleted', {
      attractionId,
      connectionsDeleted: connectionRows.length,
      imagesDeleted: images.length,
    });
  }
  return result.affectedRows > 0;
}
