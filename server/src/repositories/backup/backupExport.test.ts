import path from 'path';

import type { Trip, TripChecklist, TripContent } from '@tripdeck/shared';
import AdmZip from 'adm-zip';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeTemplate, makeTrip } from '../../test-utils/fixtures';
import { mockLogger } from '../../test-utils/loggerMock';

import { buildBackupZip, buildTripBackupData } from './backupExport';
import { TripNotFoundError } from './errors';

const mockFindById = vi.fn();
const mockFindContent = vi.fn();
const mockFindChecklist = vi.fn();
const mockFindTemplate = vi.fn();
const mockListCategories = vi.fn().mockResolvedValue([]);

vi.mock('../trip', () => ({
  findById: (...args: unknown[]) => mockFindById(...args),
  findContent: (...args: unknown[]) => mockFindContent(...args),
}));

vi.mock('../checklist/template', () => ({
  findTemplate: (...args: unknown[]) => mockFindTemplate(...args),
}));

vi.mock('../checklist/trip', () => ({
  findChecklist: (...args: unknown[]) => mockFindChecklist(...args),
}));

vi.mock('../attractionCategory/attractionCategoryRepository', () => ({
  listCategories: (...args: unknown[]) => mockListCategories(...args),
}));

vi.mock('../../storage/imageFiles', () => ({ UPLOADS_DIR: '/uploads' }));

const mockReadFile = vi.fn();
vi.mock('fs/promises', () => {
  const readFile = (...args: unknown[]) => mockReadFile(...args);
  return { readFile, default: { readFile } };
});

vi.mock('../../logger', async () => {
  const { mockLogger } = await import('../../test-utils/loggerMock');
  return { createLogger: () => mockLogger };
});

const sampleTrip: Trip = makeTrip({
  title: '東京 🗼 五日遊',
  destination: 'Tokyo',
  images: [{ id: 1, filename: 'trip1.jpg', title: '封面' }],
});

const sampleContent: TripContent = {
  tripId: 1,
  days: [
    {
      id: 10,
      day: 1,
      date: '2024-05-10',
      notes: null,
      locations: [],
      attractions: [
        {
          id: 100,
          name: 'Attraction',
          googleMapUrl: null,
          notes: null,
          categoryId: null,
          nearbyAttractions: null,
          startTime: null,
          endTime: null,
          referenceWebsites: [],
          images: [{ id: 2, filename: 'attr1.jpg', title: 'a' }],
          sortOrder: 0,
          latitude: null,
          longitude: null,
          geoSource: null,
        },
      ],
      connections: [
        {
          id: 200,
          fromAttractionId: 100,
          toAttractionId: 100,
          transportMode: 'walk',
          duration: null,
          route: null,
          notes: null,
          images: [{ id: 3, filename: 'conn1.jpg', title: 'c' }],
        },
      ],
      images: [{ id: 4, filename: 'day1.jpg', title: 'd' }],
    },
  ],
  unscheduledAttractions: [],
};

const sampleChecklist: TripChecklist = {
  tripId: 1,
  categories: [],
  occasions: [],
};

const sampleTemplate = makeTemplate();

beforeEach(() => {
  mockReadFile.mockResolvedValue(Buffer.from('fake-image-bytes'));
  mockFindTemplate.mockResolvedValue(sampleTemplate);
});

describe('buildTripBackupData', () => {
  it('throws TripNotFoundError when the trip does not exist', async () => {
    mockFindById.mockResolvedValue(null);

    await expect(buildTripBackupData(999)).rejects.toThrow(TripNotFoundError);
    expect(mockFindContent).not.toHaveBeenCalled();
    expect(mockFindChecklist).not.toHaveBeenCalled();
  });

  it('assembles trip, content, and checklist into one payload', async () => {
    mockFindById.mockResolvedValue(sampleTrip);
    mockFindContent.mockResolvedValue(sampleContent);
    mockFindChecklist.mockResolvedValue(sampleChecklist);

    const data = await buildTripBackupData(1);

    expect(data).toEqual({
      trip: {
        id: 1,
        title: '東京 🗼 五日遊',
        destination: 'Tokyo',
        startDate: '2024-05-10',
        endDate: '2024-05-12',
        description: null,
        images: sampleTrip.images,
        cover: sampleTrip.cover,
      },
      content: sampleContent,
      checklist: sampleChecklist,
      categories: [],
    });
  });

  it('leaves checklist null when the trip has none initialized', async () => {
    mockFindById.mockResolvedValue(sampleTrip);
    mockFindContent.mockResolvedValue(sampleContent);
    mockFindChecklist.mockResolvedValue(null);

    const data = await buildTripBackupData(1);

    expect(data.checklist).toBeNull();
  });

  it('falls back to an empty day list if content lookup unexpectedly returns null', async () => {
    mockFindById.mockResolvedValue(sampleTrip);
    mockFindContent.mockResolvedValue(null);
    mockFindChecklist.mockResolvedValue(null);

    const data = await buildTripBackupData(1);

    expect(data.content).toEqual({
      tripId: 1,
      days: [],
      unscheduledAttractions: [],
    });
  });
});

describe('buildBackupZip', () => {
  beforeEach(() => {
    mockFindById.mockResolvedValue(sampleTrip);
    mockFindContent.mockResolvedValue(sampleContent);
    mockFindChecklist.mockResolvedValue(sampleChecklist);
  });

  it('writes a manifest and one folder per trip with data.json and images', async () => {
    const buffer = await buildBackupZip([1]);
    const zip = new AdmZip(buffer);

    const manifest = JSON.parse(zip.readAsText('manifest.json'));
    expect(manifest).toEqual({
      formatVersion: 1,
      exportedAt: expect.any(String),
      tripCount: 1,
      trips: [{ originalTripId: 1, folder: 'trip_1', title: '東京 🗼 五日遊' }],
    });

    const data = JSON.parse(zip.readAsText('trips/trip_1/data.json'));
    expect(data.trip.title).toBe('東京 🗼 五日遊');
    expect(data.trip.images[0].title).toBe('封面');

    for (const filename of [
      'trip1.jpg',
      'attr1.jpg',
      'conn1.jpg',
      'day1.jpg',
    ]) {
      const entry = zip.getEntry(`trips/trip_1/images/${filename}`);
      expect(entry).not.toBeNull();
      expect(entry?.getData().toString()).toBe('fake-image-bytes');
    }
  });

  it.each([
    { name: 'omits categories.json by default', include: false },
    { name: 'adds every category when asked', include: true },
  ])('$name', async ({ include }) => {
    const category = { id: 1, name: '餐廳', emoji: '🍜' };
    mockListCategories.mockResolvedValueOnce([]);
    mockListCategories.mockResolvedValueOnce([{ ...category, sortOrder: 0 }]);

    const zip = new AdmZip(
      await buildBackupZip([1], { includeCategories: include }),
    );

    const manifest = JSON.parse(zip.readAsText('manifest.json'));
    expect(manifest.includesCategories).toBe(include ? true : undefined);
    expect(
      include ? JSON.parse(zip.readAsText('categories.json')) : null,
    ).toEqual(include ? { categories: [category] } : null);
    mockListCategories.mockReset().mockResolvedValue([]);
  });

  it('de-duplicates repeated trip IDs', async () => {
    const buffer = await buildBackupZip([1, 1]);
    const zip = new AdmZip(buffer);
    const manifest = JSON.parse(zip.readAsText('manifest.json'));

    expect(manifest.tripCount).toBe(1);
    expect(mockFindById).toHaveBeenCalledTimes(1);
  });

  it('skips an image that is missing on disk instead of failing the export', async () => {
    mockReadFile.mockImplementation((filePath: string) => {
      if (filePath.includes('attr1.jpg')) {
        return Promise.reject(new Error('ENOENT'));
      }
      return Promise.resolve(Buffer.from('fake-image-bytes'));
    });

    const buffer = await buildBackupZip([1]);
    const zip = new AdmZip(buffer);

    expect(zip.getEntry('trips/trip_1/images/attr1.jpg')).toBeNull();
    expect(zip.getEntry('trips/trip_1/images/day1.jpg')).not.toBeNull();
    expect(mockLogger.warn).toHaveBeenCalledWith(
      'Missing image file on disk, skipped from export',
      expect.objectContaining({ filename: 'attr1.jpg', tripId: 1 }),
    );
  });

  it('reads images asynchronously and pairs each file with its own bytes even when reads finish out of order', async () => {
    const delays: Record<string, number> = {
      'trip1.jpg': 30,
      'day1.jpg': 0,
      'attr1.jpg': 20,
      'conn1.jpg': 10,
    };
    mockReadFile.mockImplementation((filePath: string) => {
      const filename = path.basename(filePath);
      return new Promise(resolve =>
        setTimeout(
          () => resolve(Buffer.from(`bytes-${filename}`)),
          delays[filename],
        ),
      );
    });

    const buffer = await buildBackupZip([1]);
    const zip = new AdmZip(buffer);

    // adm-zip sorts entries by name when it writes the archive, so the
    // order entries were added in is not observable here; what matters is
    // that every image ends up paired with its own bytes.
    const imageEntries = zip
      .getEntries()
      .filter(entry => entry.entryName.startsWith('trips/trip_1/images/'))
      .map(entry => ({
        name: path.basename(entry.entryName),
        data: entry.getData().toString(),
      }));
    expect(imageEntries).toHaveLength(Object.keys(delays).length);
    expect(imageEntries).toEqual(
      expect.arrayContaining(
        Object.keys(delays).map(name => ({ name, data: `bytes-${name}` })),
      ),
    );
    expect(mockReadFile).toHaveBeenCalledTimes(4);
  });

  it('omits template.json and includesTemplate by default', async () => {
    const buffer = await buildBackupZip([1]);
    const zip = new AdmZip(buffer);
    const manifest = JSON.parse(zip.readAsText('manifest.json'));

    expect(zip.getEntry('template.json')).toBeNull();
    expect(manifest.includesTemplate).toBeUndefined();
    expect(mockFindTemplate).not.toHaveBeenCalled();
  });

  it('adds template.json and sets includesTemplate when requested', async () => {
    const buffer = await buildBackupZip([1], { includeTemplate: true });
    const zip = new AdmZip(buffer);
    const manifest = JSON.parse(zip.readAsText('manifest.json'));

    expect(manifest.includesTemplate).toBe(true);
    const template = JSON.parse(zip.readAsText('template.json'));
    expect(template).toEqual(sampleTemplate);
  });

  it('can export just the template with no trips', async () => {
    const buffer = await buildBackupZip([], { includeTemplate: true });
    const zip = new AdmZip(buffer);
    const manifest = JSON.parse(zip.readAsText('manifest.json'));

    expect(manifest.tripCount).toBe(0);
    expect(manifest.includesTemplate).toBe(true);
    expect(zip.getEntry('template.json')).not.toBeNull();
  });

  it('still produces a valid backup when the template has no categories yet', async () => {
    mockFindTemplate.mockResolvedValue({ categories: [] });

    const buffer = await buildBackupZip([1], { includeTemplate: true });
    const zip = new AdmZip(buffer);
    const template = JSON.parse(zip.readAsText('template.json'));

    expect(template).toEqual({ categories: [] });
  });
});
