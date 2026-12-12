import { beforeEach, describe, expect, it, vi } from 'vitest';

import { db, routeSql } from '../../test-utils/dbMocks';

import { importCategories, restoreCategories } from './categoryImport';

vi.mock('../../config/database', async () => {
  const { db } = await import('../../test-utils/dbMocks');
  return db.module;
});

vi.mock('../../logger', async () => {
  const { mockLogger } = await import('../../test-utils/loggerMock');
  return { createLogger: () => mockLogger };
});

const food = { id: 7, name: '餐廳', emoji: '🍜' };

function insertCalls(): unknown[][] {
  return db.conn.execute.mock.calls.filter(([sql]) =>
    (sql as string).startsWith('INSERT'),
  );
}

describe('categoryImport', () => {
  beforeEach(() => {
    db.conn.execute.mockReset();
    db.conn.commit.mockReset();
  });

  it.each([
    {
      name: 'reuses the category with the same name',
      existing: [{ id: 2 }],
      expectedId: 2,
      inserts: [],
    },
    {
      name: 'appends a missing category',
      existing: [],
      expectedId: 9,
      inserts: [['餐廳', '🍜', 3]],
    },
  ])('$name', async ({ existing, expectedId, inserts }) => {
    routeSql(db.conn.execute, [
      ['SELECT id', [existing]],
      ['MAX(sort_order)', [[{ next_order: 3 }]]],
      ['INSERT', [{ insertId: 9 }]],
    ]);

    const idMap = await importCategories(await db.pool.getConnection(), [food]);

    expect([...idMap]).toEqual([[7, expectedId]]);
    expect(insertCalls().map(([, params]) => params)).toEqual(inserts);
  });

  it('restores the categories in one transaction', async () => {
    routeSql(db.conn.execute, [['SELECT id', [[{ id: 2 }]]]]);

    await restoreCategories([food]);

    expect(db.conn.commit).toHaveBeenCalledTimes(1);
  });
});
