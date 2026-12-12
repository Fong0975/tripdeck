import { describe, expect, it } from 'vitest';

import { getDatesInRange, toCoverColumns, toTripResponse } from './helpers';
import type { TripRow } from './types';

describe('toCoverColumns', () => {
  it.each([
    { cover: 'auto' as const, imageId: null, random: 0 },
    { cover: 'random' as const, imageId: null, random: 1 },
    { cover: 7, imageId: 7, random: 0 },
  ])('stores $cover', ({ cover, imageId, random }) => {
    expect(toCoverColumns(cover)).toEqual({
      cover_image_id: imageId,
      cover_random: random,
    });
  });
});

describe('toTripResponse cover', () => {
  const images = [{ id: 7, filename: 'a.jpg', title: 'A' }];

  it.each([
    { name: 'nothing is stored', imageId: null, random: 0, expected: 'auto' },
    { name: 'random is stored', imageId: null, random: 1, expected: 'random' },
    { name: 'an image is stored', imageId: 7, random: 0, expected: 7 },
    {
      name: 'the stored image no longer exists',
      imageId: 8,
      random: 0,
      expected: 'auto',
    },
  ])('is $expected when $name', ({ imageId, random, expected }) => {
    const row = {
      start_date: '2026-05-10',
      end_date: '2026-05-10',
      created_at: '2026-01-01T00:00:00.000Z',
      cover_image_id: imageId,
      cover_random: random,
    } as TripRow;

    expect(toTripResponse(row, images).cover).toBe(expected);
  });
});

describe('getDatesInRange', () => {
  const tests = [
    {
      name: 'returns a single date when start equals end',
      start: '2026-05-10',
      end: '2026-05-10',
      expected: ['2026-05-10'],
    },
    {
      name: 'returns every date of a multi-day range inclusively',
      start: '2026-05-10',
      end: '2026-05-13',
      expected: ['2026-05-10', '2026-05-11', '2026-05-12', '2026-05-13'],
    },
    {
      name: 'crosses a month boundary',
      start: '2026-04-29',
      end: '2026-05-02',
      expected: ['2026-04-29', '2026-04-30', '2026-05-01', '2026-05-02'],
    },
    {
      name: 'crosses a year boundary',
      start: '2026-12-30',
      end: '2027-01-02',
      expected: ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'],
    },
    {
      name: 'includes a leap day',
      start: '2024-02-28',
      end: '2024-03-01',
      expected: ['2024-02-28', '2024-02-29', '2024-03-01'],
    },
    {
      name: 'spans a US DST transition without skipping or repeating dates',
      start: '2026-03-07',
      end: '2026-03-10',
      expected: ['2026-03-07', '2026-03-08', '2026-03-09', '2026-03-10'],
    },
    {
      name: 'returns an empty array when end is before start',
      start: '2026-05-12',
      end: '2026-05-10',
      expected: [],
    },
  ];

  it.each(tests)('$name', ({ start, end, expected }) => {
    expect(getDatesInRange(start, end)).toEqual(expected);
  });
});
