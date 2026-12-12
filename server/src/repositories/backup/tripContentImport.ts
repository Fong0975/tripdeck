import type { Attraction, DayPlan } from '@tripdeck/shared';
import type { ResultSetHeader } from 'mysql2';
import type { PoolConnection } from 'mysql2/promise';

import { createLogger } from '../../logger';
import type { TripBackupData } from '../../types/backup';
import { bulkInsert } from '../../utils/bulkInsert';
import * as imageRepo from '../image';

import { type PendingImage, toPendingImages } from './pendingImages';
import { consistencyError, toGeoColumns } from './tripImportHelpers';

const logger = createLogger('backup');

/** Old (backup) ID -> newly-inserted ID. */
type IdMap = Map<number, number>;

/**
 * Inserts the trip row itself. A chosen cover image is not set here, as the
 * images get their new IDs later (see `toPendingTripImages`).
 *
 * @param conn - Connection with an open transaction.
 * @param trip - The trip from the backup.
 * @param title - The (de-duplicated) title for the new trip.
 * @returns The new trip's ID.
 */
export async function insertTrip(
  conn: PoolConnection,
  trip: TripBackupData['trip'],
  title: string,
): Promise<number> {
  const [tripResult] = await conn.execute<ResultSetHeader>(
    `INSERT INTO trips (title, destination, start_date, end_date, description, created_at, cover_random)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      title,
      trip.destination,
      trip.startDate,
      trip.endDate,
      trip.description,
      new Date(),
      trip.cover === 'random' ? 1 : 0,
    ],
  );
  return tripResult.insertId;
}

/**
 * Inserts one attraction row (its reference websites are batched by the
 * caller).
 *
 * @returns The new attraction's ID.
 */
async function insertAttraction(
  conn: PoolConnection,
  newTripId: number,
  newDayId: number | null,
  attraction: Attraction,
  categoryId: number | null,
): Promise<number> {
  const [attractionResult] = await conn.execute<ResultSetHeader>(
    `INSERT INTO trip_attractions
       (trip_id, trip_day_id, name, google_map_url, notes, nearby_attractions, start_time, end_time, sort_order,
        latitude, longitude, geo_source, geo_key, category_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newTripId,
      newDayId,
      attraction.name,
      attraction.googleMapUrl,
      attraction.notes,
      attraction.nearbyAttractions,
      attraction.startTime,
      attraction.endTime,
      attraction.sortOrder,
      ...toGeoColumns(attraction),
      categoryId,
    ],
  );
  return attractionResult.insertId;
}

/** The id lookups shared by every attraction list of one trip. */
interface AttractionIds {
  originalTripId: number;
  /** Backup category id -> category id in this database. */
  categories: ReadonlyMap<number, number>;
  /** Filled with the new ID of every inserted attraction. */
  attractions: IdMap;
}

/**
 * Translates an attraction's category to this database's id.
 *
 * @throws {TripImportDataError} When the backup does not list the category.
 */
function newCategoryId(attraction: Attraction, ids: AttractionIds) {
  // Backups made before categories existed have no `categoryId` at all.
  if (attraction.categoryId === undefined || attraction.categoryId === null) {
    return null;
  }
  const categoryId = ids.categories.get(attraction.categoryId);
  if (categoryId === undefined) {
    throw consistencyError(
      ids.originalTripId,
      `Attraction ${attraction.id} references a category that is not in the backup`,
    );
  }
  return categoryId;
}

/**
 * Inserts a list of attractions under one day (or, with a null `newDayId`,
 * as the trip's unscheduled attractions) and their reference websites,
 * recording new attraction IDs in `ids.attractions`.
 *
 * Attractions are inserted one row at a time because their new IDs are
 * needed for child rows; the websites go in as a single multi-row insert.
 *
 * @returns The pending images of the inserted attractions.
 */
async function insertAttractions(
  conn: PoolConnection,
  newTripId: number,
  newDayId: number | null,
  attractions: readonly Attraction[],
  ids: AttractionIds,
): Promise<PendingImage[]> {
  const pendingImages: PendingImage[] = [];
  const websiteRows: unknown[][] = [];
  for (const attraction of attractions) {
    const newAttractionId = await insertAttraction(
      conn,
      newTripId,
      newDayId,
      attraction,
      newCategoryId(attraction, ids),
    );
    ids.attractions.set(attraction.id, newAttractionId);
    for (const site of attraction.referenceWebsites) {
      websiteRows.push([newAttractionId, site.url, site.title]);
    }
    pendingImages.push(
      ...toPendingImages(
        attraction.images,
        newAttractionId,
        imageRepo.addAttractionImage,
      ),
    );
  }
  await bulkInsert(
    conn,
    'trip_attraction_websites',
    ['trip_attraction_id', 'url', 'title'],
    websiteRows,
  );
  return pendingImages;
}

/**
 * Inserts one day with its locations and attractions (connections are left
 * for the second pass), recording new attraction IDs in `ids.attractions`.
 *
 * Days are inserted one row at a time because their new IDs are needed for
 * child rows; the locations are sent as a single multi-row insert.
 *
 * @returns The new day's ID and the pending images of the day and its
 *   attractions.
 */
async function insertDay(
  conn: PoolConnection,
  newTripId: number,
  day: DayPlan,
  ids: AttractionIds,
): Promise<{ newDayId: number; pendingImages: PendingImage[] }> {
  const [dayResult] = await conn.execute<ResultSetHeader>(
    'INSERT INTO trip_days (trip_id, day, date, notes) VALUES (?, ?, ?, ?)',
    [newTripId, day.day, day.date, day.notes],
  );
  const newDayId = dayResult.insertId;
  const pendingImages = toPendingImages(
    day.images,
    newDayId,
    imageRepo.addDayImage,
  );

  await bulkInsert(
    conn,
    'trip_day_locations',
    ['trip_day_id', 'name', 'sort_order'],
    day.locations.map((location, i) => [newDayId, location.name, i]),
  );

  pendingImages.push(
    ...(await insertAttractions(
      conn,
      newTripId,
      newDayId,
      day.attractions,
      ids,
    )),
  );
  return { newDayId, pendingImages };
}

/**
 * Inserts one day's connections using the remapped day and attraction IDs.
 *
 * @returns The pending images of the inserted connections.
 * @throws {TripImportDataError} When the day or a referenced attraction was
 *   not imported.
 */
async function insertDayConnections(
  conn: PoolConnection,
  originalTripId: number,
  day: DayPlan,
  dayIdMap: IdMap,
  attractionIdMap: IdMap,
): Promise<PendingImage[]> {
  const newDayId = dayIdMap.get(day.id);
  if (newDayId === undefined) {
    throw consistencyError(
      originalTripId,
      `Day ${day.id} was not imported before its connections`,
    );
  }

  const pendingImages: PendingImage[] = [];
  for (const connection of day.connections) {
    const newFromId = attractionIdMap.get(connection.fromAttractionId);
    const newToId = attractionIdMap.get(connection.toAttractionId);
    if (newFromId === undefined || newToId === undefined) {
      throw consistencyError(
        originalTripId,
        `Connection ${connection.id} references an attraction that was not imported`,
      );
    }

    const [connectionResult] = await conn.execute<ResultSetHeader>(
      `INSERT INTO trip_connections
         (trip_day_id, trip_attraction_id_from, trip_attraction_id_to, transport_mode, duration, route, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        newDayId,
        newFromId,
        newToId,
        connection.transportMode,
        connection.duration,
        connection.route,
        connection.notes,
      ],
    );
    pendingImages.push(
      ...toPendingImages(
        connection.images,
        connectionResult.insertId,
        imageRepo.addConnectionImage,
      ),
    );
  }
  return pendingImages;
}

/**
 * Inserts a trip's days, locations, attractions (+ reference websites,
 * including the unscheduled ones) and connections under `newTripId`, remapping every old ID as it goes.
 *
 * Attractions are inserted before connections in a dedicated second pass:
 * `trip_connections.trip_attraction_id_from/_to` has no `ON DELETE` clause
 * (MySQL defaults to RESTRICT), which also blocks inserting a connection
 * that references an attraction row that does not exist yet.
 *
 * @param conn - Connection with an open transaction.
 * @param data - The trip's backup data.
 * @param newTripId - The newly-inserted trip's ID.
 * @param categoryIdMap - Backup category id -> category id in this database.
 * @returns Images to write once the transaction commits, in insert order.
 * @throws {TripImportDataError} When a connection references a day or
 *   attraction that was not imported, or an attraction references a category
 *   missing from the backup.
 */
export async function importTripContent(
  conn: PoolConnection,
  data: TripBackupData,
  newTripId: number,
  categoryIdMap: ReadonlyMap<number, number>,
): Promise<PendingImage[]> {
  const dayIdMap: IdMap = new Map();
  const attractionIdMap: IdMap = new Map();
  const ids: AttractionIds = {
    originalTripId: data.trip.id,
    categories: categoryIdMap,
    attractions: attractionIdMap,
  };
  const pendingImages: PendingImage[] = [];

  for (const day of data.content.days) {
    const inserted = await insertDay(conn, newTripId, day, ids);
    dayIdMap.set(day.id, inserted.newDayId);
    pendingImages.push(...inserted.pendingImages);
  }
  pendingImages.push(
    ...(await insertAttractions(
      conn,
      newTripId,
      null,
      data.content.unscheduledAttractions ?? [],
      ids,
    )),
  );

  logger.debug('Importing connections (second pass)', {
    originalTripId: data.trip.id,
    dayCount: data.content.days.length,
  });
  for (const day of data.content.days) {
    pendingImages.push(
      ...(await insertDayConnections(
        conn,
        data.trip.id,
        day,
        dayIdMap,
        attractionIdMap,
      )),
    );
  }
  return pendingImages;
}
