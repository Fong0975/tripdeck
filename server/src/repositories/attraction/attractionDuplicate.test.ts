import { describe, expect, it, vi } from 'vitest';

import { copyImageFile } from '../../storage/imageFiles';
import { db } from '../../test-utils/dbMocks';
import * as imageRepo from '../image';

import { duplicate } from './attractionDuplicate';

vi.mock('../../config/database', async () => {
  const { db } = await import('../../test-utils/dbMocks');
  return db.module;
});

const mockPoolExecute = db.pool.execute;
const mockConnExecute = db.conn.execute;
const mockConnCommit = db.conn.commit;
const mockConnRollback = db.conn.rollback;
const mockGetConnection = db.pool.getConnection;

vi.mock('../image', () => ({
  getAttractionImages: vi.fn().mockResolvedValue([]),
  addAttractionImage: vi.fn(),
}));

vi.mock('../../storage/imageFiles', () => ({
  deleteImageFromDisk: vi.fn(),
  copyImageFile: vi.fn(),
}));

describe('attractionDuplicate', () => {
  describe('duplicate', () => {
    const originalRow = {
      id: 5,
      trip_id: 2,
      trip_day_id: 3,
      name: 'Museum',
      google_map_url: 'https://old.com',
      notes: 'notes',
      nearby_attractions: 'nearby',
      start_time: '09:00',
      end_time: '10:00',
      sort_order: 1,
      latitude: 25.033,
      longitude: 121.5654,
      geo_source: 'geocode',
      geo_key: 'a'.repeat(64),
      category_id: 3,
    };

    it('throws when the source attraction does not exist', async () => {
      mockPoolExecute.mockResolvedValue([[]]);

      await expect(duplicate(999, 10)).rejects.toThrow('Attraction not found');
      expect(mockGetConnection).not.toHaveBeenCalled();
    });

    it('duplicates the attraction with sortOrder one past the day highest sort_order, copied fields, and re-inserted reference websites', async () => {
      const websiteRows = [
        {
          id: 1,
          trip_attraction_id: originalRow.id,
          url: 'https://a.com',
          title: 'A',
        },
      ];
      mockPoolExecute.mockImplementation((sql: string) => {
        if (sql.trim().startsWith('SELECT * FROM trip_attractions')) {
          return Promise.resolve([[originalRow]]);
        }
        if (sql.includes('trip_attraction_websites')) {
          return Promise.resolve([websiteRows]);
        }
        return Promise.resolve([[]]);
      });
      mockConnExecute.mockImplementation((sql: string) => {
        if (sql.includes('MAX(sort_order)')) {
          return Promise.resolve([[{ next_order: 4 }]]);
        }
        if (sql.trim().startsWith('INSERT INTO trip_attractions')) {
          return Promise.resolve([{ insertId: 99 }]);
        }
        return Promise.resolve([{ affectedRows: 1 }]);
      });

      const result = await duplicate(originalRow.id, 10);

      expect(result.sortOrder).toBe(4);
      expect(mockConnExecute).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO trip_attractions'),
        [
          2,
          10,
          'Museum',
          'https://old.com',
          'notes',
          'nearby',
          '09:00',
          '10:00',
          4,
          25.033,
          121.5654,
          'geocode',
          'a'.repeat(64),
          3,
        ],
      );
      expect(result).toMatchObject({
        categoryId: 3,
        latitude: 25.033,
        longitude: 121.5654,
        geoSource: 'geocode',
      });
      expect(mockConnExecute).toHaveBeenCalledWith(
        'INSERT INTO trip_attraction_websites (trip_attraction_id, url, title) VALUES (?, ?, ?)',
        [99, 'https://a.com', 'A'],
      );
      expect(result.referenceWebsites).toEqual([
        { url: 'https://a.com', title: 'A' },
      ]);
      expect(mockConnCommit).toHaveBeenCalled();
    });

    it.each([
      {
        name: 'a day',
        dayId: 10 as number | null,
        lockSql: 'SELECT id FROM trip_days WHERE id = ? FOR UPDATE',
        lockParams: [10],
      },
      {
        name: 'the unscheduled list of the original trip',
        dayId: null as number | null,
        lockSql: 'SELECT id FROM trips WHERE id = ? FOR UPDATE',
        lockParams: [2],
      },
    ])(
      'appends the copy to $name using the original trip id',
      async ({ dayId, lockSql, lockParams }) => {
        mockConnExecute.mockReset();
        mockPoolExecute.mockImplementation((sql: string) => {
          if (sql.trim().startsWith('SELECT * FROM trip_attractions')) {
            return Promise.resolve([[originalRow]]);
          }
          return Promise.resolve([[]]);
        });
        mockConnExecute.mockImplementation((sql: string) => {
          if (sql.includes('MAX(sort_order)')) {
            return Promise.resolve([[{ next_order: 7 }]]);
          }
          if (sql.trim().startsWith('INSERT INTO trip_attractions')) {
            return Promise.resolve([{ insertId: 99 }]);
          }
          return Promise.resolve([{ affectedRows: 1 }]);
        });

        const result = await duplicate(originalRow.id, dayId);

        expect(mockConnExecute).toHaveBeenCalledWith(lockSql, lockParams);
        expect(mockConnExecute).toHaveBeenCalledWith(
          expect.stringContaining('(trip_id, trip_day_id, name,'),
          expect.arrayContaining([2, dayId, 7]),
        );
        expect(result.sortOrder).toBe(7);
      },
    );

    it('rolls back the transaction and rethrows when a query fails', async () => {
      mockPoolExecute.mockImplementation((sql: string) => {
        if (sql.trim().startsWith('SELECT * FROM trip_attractions')) {
          return Promise.resolve([[originalRow]]);
        }
        return Promise.resolve([[]]);
      });
      mockConnExecute.mockRejectedValueOnce(new Error('db error'));

      await expect(duplicate(originalRow.id, 10)).rejects.toThrow('db error');

      expect(mockConnRollback).toHaveBeenCalled();
      expect(mockConnCommit).not.toHaveBeenCalled();
    });

    it.each([
      {
        description: 'copyImageFile returns a new filename',
        copiedFilename: 'new1.jpg',
      },
      {
        description:
          'copyImageFile returns null because the source file is missing',
        copiedFilename: null,
      },
    ])('$description', async ({ copiedFilename }) => {
      mockPoolExecute.mockImplementation((sql: string) => {
        if (sql.trim().startsWith('SELECT * FROM trip_attractions')) {
          return Promise.resolve([[originalRow]]);
        }
        return Promise.resolve([[]]);
      });
      mockConnExecute.mockImplementation((sql: string) => {
        if (sql.includes('MAX(sort_order)')) {
          return Promise.resolve([[{ next_order: 0 }]]);
        }
        if (sql.trim().startsWith('INSERT INTO trip_attractions')) {
          return Promise.resolve([{ insertId: 99 }]);
        }
        return Promise.resolve([{ affectedRows: 1 }]);
      });
      vi.mocked(imageRepo.getAttractionImages).mockResolvedValueOnce([
        { id: 1, filename: 'old1.jpg', title: 'Photo1' },
      ]);
      vi.mocked(copyImageFile).mockReturnValueOnce(copiedFilename);
      vi.mocked(imageRepo.addAttractionImage).mockResolvedValueOnce({
        id: 2,
        filename: copiedFilename ?? '',
        title: 'Photo1',
      });

      const result = await duplicate(originalRow.id, 10);

      if (copiedFilename) {
        expect(imageRepo.addAttractionImage).toHaveBeenCalledWith(
          99,
          copiedFilename,
          'Photo1',
        );
        expect(result.images).toEqual([
          { id: 2, filename: copiedFilename, title: 'Photo1' },
        ]);
      } else {
        expect(imageRepo.addAttractionImage).not.toHaveBeenCalled();
        expect(result.images).toEqual([]);
      }
    });
  });
});
