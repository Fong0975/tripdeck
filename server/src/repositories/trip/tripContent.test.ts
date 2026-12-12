import { beforeEach, describe, expect, it, vi } from 'vitest';

import { db } from '../../test-utils/dbMocks';

import { findContent } from './tripContent';

vi.mock('../../config/database', async () => {
  const { db } = await import('../../test-utils/dbMocks');
  return db.module;
});

const mockPoolExecute = db.pool.execute;

const mockGetAttractionImagesBatch = vi.fn().mockResolvedValue(new Map());
const mockGetConnectionImagesBatch = vi.fn().mockResolvedValue(new Map());
const mockGetDayImagesBatch = vi.fn().mockResolvedValue(new Map());
// The trip's own images are irrelevant to findContent; it must only check
// that the trip exists, so this mock lets tests assert they are never loaded.
const mockGetTripImages = vi.fn().mockResolvedValue([]);
vi.mock('../image', () => ({
  getAttractionImagesBatch: (...args: unknown[]) =>
    mockGetAttractionImagesBatch(...args),
  getConnectionImagesBatch: (...args: unknown[]) =>
    mockGetConnectionImagesBatch(...args),
  getDayImagesBatch: (...args: unknown[]) => mockGetDayImagesBatch(...args),
  getTripImages: (...args: unknown[]) => mockGetTripImages(...args),
}));

/** Wires pool.execute to answer each of findContent's queries by SQL substring. */
function mockFindContentQueries(opts: {
  trip: Record<string, unknown> | null;
  days: Record<string, unknown>[];
  attractions?: Record<string, unknown>[];
  websites?: Record<string, unknown>[];
  connections?: Record<string, unknown>[];
  locations?: Record<string, unknown>[];
}) {
  mockPoolExecute.mockImplementation((sql: string) => {
    if (sql.includes('FROM trips')) {
      return Promise.resolve([opts.trip ? [opts.trip] : []]);
    }
    if (sql.includes('trip_attraction_websites')) {
      return Promise.resolve([opts.websites ?? []]);
    }
    if (sql.includes('trip_attractions')) {
      return Promise.resolve([opts.attractions ?? []]);
    }
    if (sql.includes('trip_connections')) {
      return Promise.resolve([opts.connections ?? []]);
    }
    if (sql.includes('trip_day_locations')) {
      return Promise.resolve([opts.locations ?? []]);
    }
    if (sql.includes('trip_days')) {
      return Promise.resolve([opts.days]);
    }
    return Promise.resolve([[]]);
  });
}

describe('tripContent', () => {
  beforeEach(() => {
    mockGetAttractionImagesBatch.mockResolvedValue(new Map());
    mockGetConnectionImagesBatch.mockResolvedValue(new Map());
    mockGetDayImagesBatch.mockResolvedValue(new Map());
    mockGetTripImages.mockResolvedValue([]);
  });

  describe('findContent', () => {
    it('returns null when the trip is not found', async () => {
      mockFindContentQueries({ trip: null, days: [] });

      const result = await findContent(999);

      expect(result).toBeNull();
      // trips existence check and trip_days run concurrently; nothing else.
      expect(mockPoolExecute).toHaveBeenCalledTimes(2);
      expect(mockGetDayImagesBatch).not.toHaveBeenCalled();
    });

    it('returns no days but still loads the unscheduled attractions when the trip has zero days', async () => {
      const trip = {
        id: 5,
        title: 'Trip',
        destination: null,
        start_date: '2026-07-01',
        end_date: '2026-07-02',
        description: null,
        created_at: '2026-07-01T00:00:00.000Z',
      };
      mockFindContentQueries({ trip, days: [] });

      const result = await findContent(5);

      expect(result).toEqual({
        tripId: 5,
        days: [],
        unscheduledAttractions: [],
      });
      // trips, trip_days and trip_attractions only: the day-scoped queries are skipped.
      expect(mockPoolExecute).toHaveBeenCalledTimes(3);
      expect(mockGetConnectionImagesBatch).toHaveBeenCalledWith([]);
      expect(mockGetDayImagesBatch).toHaveBeenCalledWith([]);
    });

    it.each([
      {
        name: 'no days at all',
        days: [] as Record<string, unknown>[],
      },
      {
        name: 'one day without attractions',
        days: [{ id: 10, trip_id: 5, day: 1, date: '2026-07-01', notes: null }],
      },
    ])(
      'returns attractions without a day as unscheduled, in order, with $name',
      async ({ days }) => {
        const trip = {
          id: 5,
          title: 'Trip',
          destination: null,
          start_date: '2026-07-01',
          end_date: '2026-07-01',
          description: null,
          created_at: '2026-07-01T00:00:00.000Z',
        };
        const attractions = [
          {
            id: 300,
            trip_id: 5,
            trip_day_id: null,
            name: 'Floating A',
            google_map_url: null,
            notes: null,
            nearby_attractions: null,
            start_time: null,
            end_time: null,
            sort_order: 0,
          },
          {
            id: 301,
            trip_id: 5,
            trip_day_id: null,
            name: 'Floating B',
            google_map_url: null,
            notes: null,
            nearby_attractions: null,
            start_time: null,
            end_time: null,
            sort_order: 1,
          },
        ];
        mockFindContentQueries({ trip, days, attractions });
        mockGetAttractionImagesBatch.mockResolvedValueOnce(
          new Map([[300, [{ id: 1, filename: 'f.jpg', title: 'Img F' }]]]),
        );

        const result = await findContent(5);

        expect(result?.days.every(day => day.attractions.length === 0)).toBe(
          true,
        );
        expect(
          result?.unscheduledAttractions.map(a => [a.id, a.name, a.sortOrder]),
        ).toEqual([
          [300, 'Floating A', 0],
          [301, 'Floating B', 1],
        ]);
        expect(result?.unscheduledAttractions[0].images).toEqual([
          { id: 1, filename: 'f.jpg', title: 'Img F' },
        ]);
        expect(mockPoolExecute).toHaveBeenCalledWith(
          expect.stringContaining('WHERE trip_id = ?'),
          [5],
        );
      },
    );

    it('aggregates days with attractions, websites, connections, locations, and images grouped by day', async () => {
      const trip = {
        id: 5,
        title: 'Trip',
        destination: null,
        start_date: '2026-07-01',
        end_date: '2026-07-02',
        description: null,
        created_at: '2026-07-01T00:00:00.000Z',
      };
      const days = [
        { id: 10, trip_id: 5, day: 1, date: '2026-07-01', notes: 'day note' },
        { id: 20, trip_id: 5, day: 2, date: '2026-07-02', notes: null },
      ];
      const attractions = [
        {
          id: 100,
          trip_day_id: 10,
          name: 'Attraction A',
          google_map_url: 'https://maps.example/a',
          notes: 'note a',
          nearby_attractions: 'nearby a',
          start_time: '09:00',
          end_time: '10:00',
          sort_order: 0,
          latitude: 35.01,
          longitude: 135.67,
          geo_source: 'url',
          geo_key: 'k'.repeat(64),
        },
        {
          id: 101,
          trip_day_id: 10,
          name: 'Attraction B',
          google_map_url: null,
          notes: null,
          nearby_attractions: null,
          start_time: null,
          end_time: null,
          sort_order: 1,
        },
      ];
      const websites = [
        {
          id: 1,
          trip_attraction_id: 100,
          url: 'https://site.example',
          title: 'Site',
        },
      ];
      const connections = [
        {
          id: 500,
          trip_day_id: 10,
          trip_attraction_id_from: 100,
          trip_attraction_id_to: 101,
          transport_mode: 'walk',
          duration: '10min',
          route: 'route',
          notes: 'notes',
        },
      ];
      const locations = [
        { id: 900, trip_day_id: 10, name: 'Place A', sort_order: 0 },
        { id: 901, trip_day_id: 20, name: 'Place B', sort_order: 0 },
      ];
      mockFindContentQueries({
        trip,
        days,
        attractions,
        websites,
        connections,
        locations,
      });
      mockGetAttractionImagesBatch.mockResolvedValueOnce(
        new Map([[100, [{ id: 1, filename: 'a.jpg', title: 'Img A' }]]]),
      );
      mockGetConnectionImagesBatch.mockResolvedValueOnce(
        new Map([[500, [{ id: 2, filename: 'c.jpg', title: 'Img C' }]]]),
      );
      mockGetDayImagesBatch.mockResolvedValueOnce(
        new Map([[10, [{ id: 3, filename: 'd.jpg', title: 'Img D' }]]]),
      );

      const result = await findContent(5);

      expect(result).toEqual({
        tripId: 5,
        days: [
          {
            id: 10,
            day: 1,
            date: '2026-07-01',
            notes: 'day note',
            locations: [{ id: 900, name: 'Place A' }],
            attractions: [
              {
                id: 100,
                name: 'Attraction A',
                googleMapUrl: 'https://maps.example/a',
                notes: 'note a',
                categoryId: null,
                nearbyAttractions: 'nearby a',
                startTime: '09:00',
                endTime: '10:00',
                referenceWebsites: [
                  { url: 'https://site.example', title: 'Site' },
                ],
                images: [{ id: 1, filename: 'a.jpg', title: 'Img A' }],
                sortOrder: 0,
                latitude: 35.01,
                longitude: 135.67,
                geoSource: 'url',
              },
              {
                id: 101,
                name: 'Attraction B',
                googleMapUrl: null,
                notes: null,
                categoryId: null,
                nearbyAttractions: null,
                startTime: null,
                endTime: null,
                referenceWebsites: [],
                images: [],
                sortOrder: 1,
                latitude: null,
                longitude: null,
                geoSource: null,
              },
            ],
            connections: [
              {
                id: 500,
                fromAttractionId: 100,
                toAttractionId: 101,
                transportMode: 'walk',
                duration: '10min',
                route: 'route',
                notes: 'notes',
                images: [{ id: 2, filename: 'c.jpg', title: 'Img C' }],
              },
            ],
            images: [{ id: 3, filename: 'd.jpg', title: 'Img D' }],
          },
          {
            id: 20,
            day: 2,
            date: '2026-07-02',
            notes: null,
            locations: [{ id: 901, name: 'Place B' }],
            attractions: [],
            connections: [],
            images: [],
          },
        ],
        unscheduledAttractions: [],
      });
      expect(mockGetAttractionImagesBatch).toHaveBeenCalledWith([100, 101]);
      expect(mockGetConnectionImagesBatch).toHaveBeenCalledWith([500]);
      expect(mockGetDayImagesBatch).toHaveBeenCalledWith([10, 20]);
      expect(mockPoolExecute).toHaveBeenCalledWith(
        expect.stringContaining('trip_attraction_websites'),
        [100, 101],
      );
      expect(mockPoolExecute).toHaveBeenCalledWith(
        'SELECT id FROM trips WHERE id = ?',
        [5],
      );
      expect(mockGetTripImages).not.toHaveBeenCalled();
    });

    it('skips the websites query entirely when there are zero attractions', async () => {
      const trip = {
        id: 5,
        title: 'Trip',
        destination: null,
        start_date: '2026-07-01',
        end_date: '2026-07-01',
        description: null,
        created_at: '2026-07-01T00:00:00.000Z',
      };
      const days = [
        { id: 10, trip_id: 5, day: 1, date: '2026-07-01', notes: null },
      ];
      mockFindContentQueries({
        trip,
        days,
        attractions: [],
        connections: [],
        locations: [],
      });

      const result = await findContent(5);

      expect(result?.days[0]).toEqual({
        id: 10,
        day: 1,
        date: '2026-07-01',
        notes: null,
        locations: [],
        attractions: [],
        connections: [],
        images: [],
      });
      const websiteCalls = mockPoolExecute.mock.calls.filter(([sql]) =>
        (sql as string).includes('trip_attraction_websites'),
      );
      expect(websiteCalls).toHaveLength(0);
      // trips, trip_days, trip_attractions, trip_connections, trip_day_locations
      expect(mockPoolExecute).toHaveBeenCalledTimes(5);
    });
  });
});
