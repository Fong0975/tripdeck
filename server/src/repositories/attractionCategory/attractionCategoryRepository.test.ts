import { beforeEach, describe, expect, it, vi } from 'vitest';

import { db, routeSql } from '../../test-utils/dbMocks';

import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  reorderCategories,
  updateCategory,
} from './attractionCategoryRepository';

vi.mock('../../config/database', async () => {
  const { db } = await import('../../test-utils/dbMocks');
  return db.module;
});

const row = { id: 2, name: '餐廳', emoji: '🍽️', sort_order: 1 };
const category = { id: 2, name: '餐廳', emoji: '🍽️', sortOrder: 1 };
const duplicate = Object.assign(new Error('dup'), { code: 'ER_DUP_ENTRY' });

describe('attractionCategoryRepository', () => {
  beforeEach(() => {
    db.pool.execute.mockReset();
    db.conn.execute.mockReset();
  });

  it('lists the categories in their stored order', async () => {
    db.pool.execute.mockResolvedValue([[row]]);

    expect(await listCategories()).toEqual([category]);
  });

  describe('getCategory', () => {
    it.each([
      { name: 'returns the category', rows: [row], expected: category },
      { name: 'returns null when missing', rows: [], expected: null },
    ])('$name', async ({ rows, expected }) => {
      db.pool.execute.mockResolvedValue([rows]);

      expect(await getCategory(2)).toEqual(expected);
    });
  });

  describe('createCategory', () => {
    it('appends the category after the highest sort_order', async () => {
      routeSql(db.conn.execute, [
        ['MAX(sort_order)', [[{ next_order: 1 }]]],
        ['INSERT INTO', [{ insertId: 2 }]],
      ]);

      expect(await createCategory('餐廳', '🍽️')).toEqual({
        status: 'created',
        category,
      });
    });

    it('reports a taken name', async () => {
      db.conn.execute
        .mockResolvedValueOnce([[{ next_order: 0 }]])
        .mockRejectedValueOnce(duplicate);

      expect(await createCategory('餐廳', '🍽️')).toEqual({
        status: 'duplicate',
      });
    });

    it('rethrows other errors', async () => {
      const failure = new Error('connection lost');
      db.conn.execute
        .mockResolvedValueOnce([[{ next_order: 0 }]])
        .mockRejectedValueOnce(failure);

      await expect(createCategory('餐廳', '🍽️')).rejects.toBe(failure);
    });
  });

  describe('updateCategory', () => {
    it.each([
      {
        name: 'returns the updated category',
        rows: [row],
        expected: { status: 'updated', category },
      },
      {
        name: 'reports a missing category',
        rows: [],
        expected: { status: 'not_found' },
      },
    ])('$name', async ({ rows, expected }) => {
      db.pool.execute
        .mockResolvedValueOnce([{ affectedRows: rows.length }])
        .mockResolvedValueOnce([rows]);

      expect(await updateCategory(2, '餐廳', '🍽️')).toEqual(expected);
    });

    it('reports a name another category has', async () => {
      db.pool.execute.mockRejectedValueOnce(duplicate);

      expect(await updateCategory(2, '景點', '📍')).toEqual({
        status: 'duplicate',
      });
    });

    it('rethrows other errors', async () => {
      const failure = new Error('connection lost');
      db.pool.execute.mockRejectedValueOnce(failure);

      await expect(updateCategory(2, '景點', '📍')).rejects.toBe(failure);
    });
  });

  describe('deleteCategory', () => {
    it.each([
      { affectedRows: 1, expected: true },
      { affectedRows: 0, expected: false },
    ])(
      'returns $expected when $affectedRows rows are deleted',
      async ({ affectedRows, expected }) => {
        db.pool.execute.mockResolvedValue([{ affectedRows }]);

        expect(await deleteCategory(2)).toBe(expected);
      },
    );
  });

  it('rejects a reorder that does not list every category', async () => {
    db.conn.execute.mockResolvedValue([[{ id: 1 }, { id: 2 }]]);

    expect(await reorderCategories([2])).toBe('invalid_order');
  });
});
