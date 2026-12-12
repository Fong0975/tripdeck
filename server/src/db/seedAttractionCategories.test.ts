import { beforeEach, describe, expect, it, vi } from 'vitest';

import { db } from '../test-utils/dbMocks';

import { seedAttractionCategories } from './seedAttractionCategories';

vi.mock('../config/database', async () => {
  const { db } = await import('../test-utils/dbMocks');
  return db.module;
});

vi.mock('../logger', async () => {
  const { mockLogger } = await import('../test-utils/loggerMock');
  return { createLogger: () => mockLogger };
});

describe('seedAttractionCategories', () => {
  beforeEach(() => {
    db.pool.execute.mockReset();
    db.pool.execute.mockResolvedValue([{ affectedRows: 3 }]);
  });

  it('inserts the default categories in order', async () => {
    await seedAttractionCategories();

    expect(db.pool.execute).toHaveBeenCalledTimes(1);
    const [sql, params] = db.pool.execute.mock.calls[0] as [string, unknown[]];
    expect(sql.replace(/\s+/g, ' ')).toBe(
      'INSERT IGNORE INTO attraction_categories (name, emoji, sort_order) VALUES (?, ?, ?), (?, ?, ?), (?, ?, ?)',
    );
    expect(params).toEqual(['景點', '📍', 0, '餐廳', '🍽️', 1, '住宿', '🏨', 2]);
  });
});
