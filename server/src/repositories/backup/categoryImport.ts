import type { RowDataPacket } from 'mysql2';
import type { PoolConnection } from 'mysql2/promise';

import { createLogger } from '../../logger';
import type { BackupCategory } from '../../types/backup';
import { withTransaction } from '../../utils/withTransaction';
import { insertCategory } from '../attractionCategory/attractionCategoryRepository';

const logger = createLogger('backup');

interface IdRow extends RowDataPacket {
  id: number;
}

/**
 * Makes sure every category of a backup exists, matching by name (compared
 * with the column's collation). An existing category is used as it is, so
 * its emoji is never overwritten; a missing one is appended.
 *
 * @param conn - Connection with an open transaction.
 * @param categories - Categories as stored in the backup.
 * @returns Backup category id -> category id in this database.
 */
export async function importCategories(
  conn: PoolConnection,
  categories: readonly BackupCategory[],
): Promise<Map<number, number>> {
  const idMap = new Map<number, number>();
  for (const { id, name, emoji } of categories) {
    const [rows] = await conn.execute<IdRow[]>(
      'SELECT id FROM attraction_categories WHERE name = ?',
      [name],
    );
    if (rows[0]) {
      idMap.set(id, rows[0].id);
      continue;
    }
    const created = await insertCategory(conn, name, emoji);
    idMap.set(id, created.id);
    logger.info('Created attraction category from backup', { name });
  }
  return idMap;
}

/**
 * Adds the categories of a system backup that are missing here, in one
 * transaction. Nothing is changed or removed.
 *
 * @param categories - The backup's full category list.
 */
export async function restoreCategories(
  categories: readonly BackupCategory[],
): Promise<void> {
  await withTransaction(async conn => {
    await importCategories(conn, categories);
  });
}
