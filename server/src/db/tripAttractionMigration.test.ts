import { beforeEach, describe, expect, it, vi } from 'vitest';

import { db } from '../test-utils/dbMocks';
import { mockLogger } from '../test-utils/loggerMock';

import { migrateTripAttractionScope } from './tripAttractionMigration';

vi.mock('../config/database', async () => {
  const { db } = await import('../test-utils/dbMocks');
  return db.module;
});

vi.mock('../logger', async () => {
  const { mockLogger } = await import('../test-utils/loggerMock');
  return { createLogger: () => mockLogger };
});

const mockPoolExecute = db.pool.execute;

/** Whitespace-normalised SQL of every statement issued so far. */
function statements(): string[] {
  return mockPoolExecute.mock.calls.map(([sql]) =>
    (sql as string).replace(/\s+/g, ' ').trim(),
  );
}

interface LiveTable {
  exists: boolean;
  columns: string[];
  dayIdNullable: boolean;
  orphanRows?: number;
}

/** Answers the introspection queries and plain statements for a live table. */
function mockLiveTable({
  exists,
  columns,
  dayIdNullable,
  orphanRows = 0,
}: LiveTable): void {
  mockPoolExecute.mockImplementation(async (sql: string) => {
    if (sql.includes('information_schema.TABLES')) {
      return [exists ? [{ TABLE_NAME: 'trip_attractions' }] : []];
    }
    if (sql.includes('SELECT COLUMN_NAME')) {
      return [columns.map(COLUMN_NAME => ({ COLUMN_NAME }))];
    }
    if (sql.includes('IS_NULLABLE')) {
      return [[{ isNullable: dayIdNullable ? 'YES' : 'NO' }]];
    }
    if (sql.startsWith('DELETE FROM')) {
      return [{ affectedRows: orphanRows }];
    }
    return [{ affectedRows: 0 }];
  });
}

describe('db/tripAttractionMigration', () => {
  beforeEach(() => {
    mockPoolExecute.mockReset();
    mockLogger.warn.mockClear();
  });

  describe('migrateTripAttractionScope', () => {
    it('does nothing when the table does not exist yet', async () => {
      mockLiveTable({ exists: false, columns: [], dayIdNullable: false });

      await migrateTripAttractionScope('db');

      expect(statements().filter(sql => sql.startsWith('ALTER'))).toEqual([]);
    });

    it('does nothing when the table is already migrated', async () => {
      mockLiveTable({
        exists: true,
        columns: ['id', 'trip_id', 'trip_day_id'],
        dayIdNullable: true,
      });

      await migrateTripAttractionScope('db');

      expect(
        statements().filter(sql => /^(ALTER|UPDATE|DELETE)/.test(sql)),
      ).toEqual([]);
    });

    it('adds trip_id nullable, backfills it, then tightens it, before relaxing trip_day_id', async () => {
      mockLiveTable({
        exists: true,
        columns: ['id', 'trip_day_id'],
        dayIdNullable: false,
      });

      await migrateTripAttractionScope('db');

      const writes = statements().filter(sql =>
        /^(ALTER|UPDATE|DELETE)/.test(sql),
      );
      expect(writes).toEqual([
        'ALTER TABLE trip_attractions ADD COLUMN trip_id INT NULL',
        'UPDATE trip_attractions ta JOIN trip_days td ON td.id = ta.trip_day_id SET ta.trip_id = td.trip_id WHERE ta.trip_id IS NULL',
        'DELETE FROM trip_attractions WHERE trip_id IS NULL',
        'ALTER TABLE trip_attractions MODIFY COLUMN trip_id INT NOT NULL',
        'ALTER TABLE trip_attractions MODIFY COLUMN trip_day_id INT NULL',
      ]);
    });

    it('only relaxes trip_day_id when trip_id already exists', async () => {
      mockLiveTable({
        exists: true,
        columns: ['id', 'trip_id', 'trip_day_id'],
        dayIdNullable: false,
      });

      await migrateTripAttractionScope('db');

      expect(
        statements().filter(sql => /^(ALTER|UPDATE|DELETE)/.test(sql)),
      ).toEqual([
        'ALTER TABLE trip_attractions MODIFY COLUMN trip_day_id INT NULL',
      ]);
    });

    it('warns when attractions without any trip had to be deleted', async () => {
      mockLiveTable({
        exists: true,
        columns: ['id', 'trip_day_id'],
        dayIdNullable: true,
        orphanRows: 2,
      });

      await migrateTripAttractionScope('db');

      expect(mockLogger.warn).toHaveBeenCalledWith(
        'Deleted attractions that belonged to no trip',
        { deletedRows: 2 },
      );
    });
  });
});
