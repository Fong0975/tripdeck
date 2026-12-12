import type { ResultSetHeader, RowDataPacket } from 'mysql2';

import pool from '../config/database';
import { createLogger } from '../logger';

import { getExistingColumns, tableExists } from './introspect';

const logger = createLogger('db');

const TABLE = 'trip_attractions';

/**
 * @returns Whether `column` of the live table is declared NOT NULL.
 */
async function isNotNull(dbName: string, column: string): Promise<boolean> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT IS_NULLABLE AS isNullable
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [dbName, TABLE, column],
  );
  return rows.length > 0 && rows[0].isNullable === 'NO';
}

/**
 * Adds `trip_attractions.trip_id`, filled from each attraction's day.
 *
 * The column is added nullable and only tightened after the backfill: adding
 * it as NOT NULL would fill existing rows with 0, and the foreign key added
 * afterwards would then treat them as orphans and delete them. Rows that
 * still have no trip afterwards belong to no trip at all and are removed.
 */
async function addTripIdColumn(): Promise<void> {
  await pool.execute(`ALTER TABLE ${TABLE} ADD COLUMN trip_id INT NULL`);
  await pool.execute(
    `UPDATE ${TABLE} ta
     JOIN trip_days td ON td.id = ta.trip_day_id
     SET ta.trip_id = td.trip_id
     WHERE ta.trip_id IS NULL`,
  );
  const [orphans] = await pool.execute<ResultSetHeader>(
    `DELETE FROM ${TABLE} WHERE trip_id IS NULL`,
  );
  if (orphans.affectedRows > 0) {
    logger.warn('Deleted attractions that belonged to no trip', {
      deletedRows: orphans.affectedRows,
    });
  }
  await pool.execute(`ALTER TABLE ${TABLE} MODIFY COLUMN trip_id INT NOT NULL`);
  logger.info('Added column and backfilled it', {
    table: TABLE,
    column: 'trip_id',
  });
}

/**
 * Prepares an existing `trip_attractions` table for attractions that are not
 * scheduled on any day: backfills the new `trip_id` column and lets
 * `trip_day_id` be NULL. Must run before the generic table alignment so the
 * `trip_id` foreign key is only added once every row has a valid trip.
 * Idempotent, and a no-op on a fresh database.
 *
 * @param dbName - Schema name of the live database.
 */
export async function migrateTripAttractionScope(
  dbName: string,
): Promise<void> {
  if (!(await tableExists(dbName, TABLE))) {
    return;
  }

  const columns = await getExistingColumns(dbName, TABLE);
  if (!columns.has('trip_id')) {
    await addTripIdColumn();
  }

  if (await isNotNull(dbName, 'trip_day_id')) {
    await pool.execute(
      `ALTER TABLE ${TABLE} MODIFY COLUMN trip_day_id INT NULL`,
    );
    logger.info('Made column nullable', {
      table: TABLE,
      column: 'trip_day_id',
    });
  }
}
