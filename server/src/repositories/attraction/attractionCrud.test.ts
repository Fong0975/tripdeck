import type { UpdateAttractionBody } from '@tripdeck/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { db } from '../../test-utils/dbMocks';
import * as imageRepo from '../image';

import { create, deleteById, update } from './attractionCrud';

vi.mock('../../config/database', async () => {
  const { db } = await import('../../test-utils/dbMocks');
  return db.module;
});

const mockPoolExecute = db.pool.execute;
const mockConnExecute = db.conn.execute;
const mockConnCommit = db.conn.commit;
const mockConnRollback = db.conn.rollback;
const mockGetConnection = db.pool.getConnection;

const mockConnectionDeleteById = vi.fn().mockResolvedValue(true);
vi.mock('../connection', () => ({
  deleteById: (...args: unknown[]) => mockConnectionDeleteById(...args),
}));

vi.mock('../image', () => ({
  getAttractionImages: vi.fn().mockResolvedValue([]),
  addAttractionImage: vi.fn(),
}));

vi.mock('../../storage/imageFiles', () => ({
  deleteImageFromDisk: vi.fn(),
  copyImageFile: vi.fn(),
}));

describe('attractionCrud', () => {
  beforeEach(() => {
    mockConnectionDeleteById.mockResolvedValue(true);
  });

  describe('deleteById', () => {
    it('deletes every trip_connections row referencing the attraction before deleting it', async () => {
      mockPoolExecute.mockImplementation((sql: string) => {
        if (sql.trim().startsWith('SELECT')) {
          return Promise.resolve([[{ id: 1 }, { id: 2 }]]);
        }
        return Promise.resolve([{ affectedRows: 1 }]);
      });

      const result = await deleteById(100);

      expect(mockConnectionDeleteById).toHaveBeenNthCalledWith(1, 1);
      expect(mockConnectionDeleteById).toHaveBeenNthCalledWith(2, 2);
      expect(result).toBe(true);
    });

    it('returns false and does not delete any connection when the attraction does not exist', async () => {
      mockPoolExecute.mockImplementation((sql: string) => {
        if (sql.trim().startsWith('SELECT')) {
          return Promise.resolve([[]]);
        }
        return Promise.resolve([{ affectedRows: 0 }]);
      });

      const result = await deleteById(999);

      expect(mockConnectionDeleteById).not.toHaveBeenCalled();
      expect(result).toBe(false);
    });
  });

  describe('create', () => {
    it.each([
      {
        name: 'a day',
        dayId: 10 as number | null,
        lockSql: 'SELECT id FROM trip_days WHERE id = ? FOR UPDATE',
        lockParams: [10],
      },
      {
        name: 'the unscheduled list',
        dayId: null as number | null,
        lockSql: 'SELECT id FROM trips WHERE id = ? FOR UPDATE',
        lockParams: [4],
      },
    ])(
      'inserts into $name with the trip id and a locked sort order',
      async ({ dayId, lockSql, lockParams }) => {
        mockConnExecute.mockReset();
        mockConnExecute.mockImplementation((sql: string) => {
          if (sql.includes('MAX(sort_order)')) {
            return Promise.resolve([[{ next_order: 6 }]]);
          }
          if (sql.trim().startsWith('INSERT INTO trip_attractions')) {
            return Promise.resolve([{ insertId: 9 }]);
          }
          return Promise.resolve([{ affectedRows: 1 }]);
        });

        const result = await create(4, dayId, { name: 'Park' });

        expect(mockConnExecute).toHaveBeenCalledWith(lockSql, lockParams);
        expect(mockConnExecute).toHaveBeenCalledWith(
          expect.stringContaining('(trip_id, trip_day_id, name,'),
          [4, dayId, 'Park', null, null, null, null, null, 6, null],
        );
        expect(result).toMatchObject({ id: 9, name: 'Park', sortOrder: 6 });
      },
    );

    it('computes sortOrder as one past the day highest sort_order and defaults optional fields to null', async () => {
      mockConnExecute.mockImplementation((sql: string) => {
        if (sql.includes('MAX(sort_order)')) {
          return Promise.resolve([[{ next_order: 3 }]]);
        }
        if (sql.trim().startsWith('INSERT INTO trip_attractions')) {
          return Promise.resolve([{ insertId: 1 }]);
        }
        return Promise.resolve([{ affectedRows: 1 }]);
      });

      const result = await create(1, 10, { name: 'Museum' });

      expect(mockConnExecute).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO trip_attractions'),
        [1, 10, 'Museum', null, null, null, null, null, 3, null],
      );
      expect(mockConnCommit).toHaveBeenCalled();
      expect(result).toEqual({
        id: 1,
        name: 'Museum',
        googleMapUrl: null,
        notes: null,
        categoryId: null,
        nearbyAttractions: null,
        startTime: null,
        endTime: null,
        referenceWebsites: [],
        images: [],
        sortOrder: 3,
        latitude: null,
        longitude: null,
        geoSource: null,
      });
    });

    it('inserts a row for each provided reference website', async () => {
      mockConnExecute.mockImplementation((sql: string) => {
        if (sql.includes('MAX(sort_order)')) {
          return Promise.resolve([[{ next_order: 0 }]]);
        }
        if (sql.trim().startsWith('INSERT INTO trip_attractions')) {
          return Promise.resolve([{ insertId: 1 }]);
        }
        return Promise.resolve([{ affectedRows: 1 }]);
      });

      const websites = [
        { url: 'https://a.com', title: 'A' },
        { url: 'https://b.com', title: 'B' },
      ];

      const result = await create(1, 10, {
        name: 'Museum',
        referenceWebsites: websites,
      });

      expect(mockConnExecute).toHaveBeenCalledWith(
        'INSERT INTO trip_attraction_websites (trip_attraction_id, url, title) VALUES (?, ?, ?)',
        [1, 'https://a.com', 'A'],
      );
      expect(mockConnExecute).toHaveBeenCalledWith(
        'INSERT INTO trip_attraction_websites (trip_attraction_id, url, title) VALUES (?, ?, ?)',
        [1, 'https://b.com', 'B'],
      );
      expect(result.referenceWebsites).toEqual(websites);
    });

    it('rolls back the transaction and rethrows when a query fails', async () => {
      mockConnExecute.mockRejectedValueOnce(new Error('db error'));

      await expect(create(1, 10, { name: 'Museum' })).rejects.toThrow(
        'db error',
      );

      expect(mockConnRollback).toHaveBeenCalled();
      expect(mockConnCommit).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const currentRow = {
      id: 5,
      trip_day_id: 10,
      name: 'Old Name',
      google_map_url: 'https://old.com',
      notes: 'old notes',
      nearby_attractions: 'old nearby',
      start_time: '09:00',
      end_time: '10:00',
      sort_order: 2,
      category_id: 3,
    };

    function mockSelectSequence(
      current: typeof currentRow,
      updated: typeof currentRow,
      websiteRows: unknown[] = [],
    ) {
      let selectCount = 0;
      mockPoolExecute.mockImplementation((sql: string) => {
        if (sql.trim().startsWith('SELECT * FROM trip_attractions')) {
          selectCount++;
          return Promise.resolve([[selectCount === 1 ? current : updated]]);
        }
        if (sql.includes('trip_attraction_websites')) {
          return Promise.resolve([websiteRows]);
        }
        return Promise.resolve([[]]);
      });
    }

    function buildUpdateData(
      field: string,
      value: unknown,
    ): UpdateAttractionBody {
      return { name: 'New Name', [field]: value } as UpdateAttractionBody;
    }

    it('returns null and does not start a transaction when the attraction does not exist', async () => {
      mockPoolExecute.mockResolvedValue([[]]);

      const result = await update(999, { name: 'New' });

      expect(result).toBeNull();
      expect(mockGetConnection).not.toHaveBeenCalled();
    });

    describe('per-field fallback semantics', () => {
      it('keeps every current value when only the name is provided', async () => {
        mockSelectSequence(currentRow, currentRow);
        mockConnExecute.mockResolvedValue([{ affectedRows: 1 }]);

        await update(currentRow.id, { name: 'New Name' });

        const updateCall = mockConnExecute.mock.calls.find(([sql]) =>
          sql.includes('UPDATE trip_attractions'),
        );
        expect(updateCall?.[1]).toEqual([
          'New Name',
          currentRow.google_map_url,
          currentRow.notes,
          currentRow.nearby_attractions,
          currentRow.start_time,
          currentRow.end_time,
          currentRow.category_id,
          currentRow.id,
        ]);
        expect(mockConnExecute).not.toHaveBeenCalledWith(
          'DELETE FROM trip_attraction_websites WHERE trip_attraction_id = ?',
          expect.anything(),
        );
        expect(mockConnCommit).toHaveBeenCalled();
        expect(mockConnRollback).not.toHaveBeenCalled();
      });

      it.each([
        { field: 'googleMapUrl', paramIndex: 1, newValue: 'https://new.com' },
        { field: 'notes', paramIndex: 2, newValue: 'new notes' },
        { field: 'startTime', paramIndex: 4, newValue: '11:00' },
        { field: 'categoryId', paramIndex: 6, newValue: 8 },
        { field: 'categoryId', paramIndex: 6, newValue: null },
      ])(
        'uses the new value for $field when it is provided in data',
        async ({ field, paramIndex, newValue }) => {
          mockSelectSequence(currentRow, currentRow);
          mockConnExecute.mockResolvedValue([{ affectedRows: 1 }]);

          await update(currentRow.id, buildUpdateData(field, newValue));

          const updateCall = mockConnExecute.mock.calls.find(([sql]) =>
            sql.includes('UPDATE trip_attractions'),
          );
          expect(updateCall?.[1][paramIndex]).toBe(newValue);
        },
      );
    });

    it('replaces reference websites when referenceWebsites is provided as an array', async () => {
      mockSelectSequence(currentRow, currentRow);
      mockConnExecute.mockResolvedValue([{ affectedRows: 1 }]);

      await update(currentRow.id, {
        referenceWebsites: [{ url: 'https://a.com', title: 'A' }],
      });

      expect(mockConnExecute).toHaveBeenCalledWith(
        'DELETE FROM trip_attraction_websites WHERE trip_attraction_id = ?',
        [currentRow.id],
      );
      expect(mockConnExecute).toHaveBeenCalledWith(
        'INSERT INTO trip_attraction_websites (trip_attraction_id, url, title) VALUES (?, ?, ?)',
        [currentRow.id, 'https://a.com', 'A'],
      );
    });

    it('rolls back the transaction and rethrows when a query fails', async () => {
      mockPoolExecute.mockResolvedValueOnce([[currentRow]]);
      mockConnExecute.mockRejectedValueOnce(new Error('db error'));

      await expect(update(currentRow.id, { name: 'New Name' })).rejects.toThrow(
        'db error',
      );

      expect(mockConnRollback).toHaveBeenCalled();
      expect(mockConnCommit).not.toHaveBeenCalled();
    });

    it('returns the updated attraction reflecting the re-selected row, websites, and images', async () => {
      const updatedRow = {
        ...currentRow,
        name: 'New Name',
        google_map_url: 'https://new.com',
      };
      const websiteRows = [
        {
          id: 1,
          trip_attraction_id: currentRow.id,
          url: 'https://a.com',
          title: 'A',
        },
      ];
      const images = [{ id: 1, filename: 'abc.jpg', title: 'Photo' }];

      mockSelectSequence(currentRow, updatedRow, websiteRows);
      mockConnExecute.mockResolvedValue([{ affectedRows: 1 }]);
      vi.mocked(imageRepo.getAttractionImages).mockResolvedValueOnce(images);

      const result = await update(currentRow.id, {
        name: 'New Name',
        googleMapUrl: 'https://new.com',
      });

      expect(result).toEqual({
        id: updatedRow.id,
        name: 'New Name',
        googleMapUrl: 'https://new.com',
        notes: updatedRow.notes,
        categoryId: updatedRow.category_id,
        nearbyAttractions: updatedRow.nearby_attractions,
        startTime: updatedRow.start_time,
        endTime: updatedRow.end_time,
        referenceWebsites: [{ url: 'https://a.com', title: 'A' }],
        images,
        sortOrder: updatedRow.sort_order,
        latitude: null,
        longitude: null,
        geoSource: null,
      });
    });

    describe('geo reset', () => {
      const resetSql = expect.stringContaining('SET latitude = NULL');

      it.each([
        {
          description: 'name changes',
          data: { name: 'New Name' },
          expectReset: true,
        },
        {
          description: 'googleMapUrl changes',
          data: { googleMapUrl: 'https://new.com' },
          expectReset: true,
        },
        {
          description: 'googleMapUrl is cleared',
          data: { googleMapUrl: null },
          expectReset: true,
        },
        {
          description: 'name and googleMapUrl are resent unchanged',
          data: { name: 'Old Name', googleMapUrl: 'https://old.com' },
          expectReset: false,
        },
        {
          description: 'only unrelated fields change',
          data: { notes: 'new notes', startTime: '11:00' },
          expectReset: false,
        },
      ])(
        'resets stored coordinates only when $description',
        async ({ data, expectReset }) => {
          mockSelectSequence(currentRow, currentRow);
          mockConnExecute.mockResolvedValue([{ affectedRows: 1 }]);

          await update(currentRow.id, data as UpdateAttractionBody);

          if (expectReset) {
            expect(mockConnExecute).toHaveBeenCalledWith(resetSql, [
              currentRow.id,
            ]);
          } else {
            expect(mockConnExecute).not.toHaveBeenCalledWith(
              resetSql,
              expect.anything(),
            );
          }
        },
      );
    });
  });
});
