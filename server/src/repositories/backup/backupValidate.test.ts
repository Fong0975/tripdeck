import type { ChecklistTemplate } from '@tripdeck/shared';
import AdmZip from 'adm-zip';
import { describe, expect, it, vi } from 'vitest';

import { makeTemplate, makeTripBackupData } from '../../test-utils/fixtures';
import { mockLogger } from '../../test-utils/loggerMock';
import type { BackupManifest, TripBackupData } from '../../types/backup';

vi.mock('../../logger', async () => {
  const { mockLogger } = await import('../../test-utils/loggerMock');
  return { createLogger: () => mockLogger };
});

import { parseBackupZip } from './backupValidate';
import { BackupValidationError } from './errors';
import {
  MAX_ENTRY_UNCOMPRESSED_BYTES,
  MAX_TOTAL_UNCOMPRESSED_BYTES,
} from './zipSizeGuard';

/** Runs `fn`, expecting it to throw a `BackupValidationError`, and returns that error. */
function captureValidationError(fn: () => unknown): BackupValidationError {
  try {
    fn();
  } catch (err) {
    expect(err).toBeInstanceOf(BackupValidationError);
    return err as BackupValidationError;
  }
  throw new Error('Expected parseBackupZip to throw a BackupValidationError');
}

function sampleTripData(
  overrides: Partial<TripBackupData['trip']> = {},
): TripBackupData {
  return makeTripBackupData({
    trip: {
      title: 'Trip',
      destination: null,
      images: [{ id: 1, filename: 'trip1.jpg', title: 'cover' }],
      ...overrides,
    },
    content: {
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
          connections: [],
          images: [],
        },
      ],
    },
  });
}

function collectAllFilenames(data: TripBackupData): string[] {
  const filenames = data.trip.images.map(i => i.filename);
  for (const day of data.content.days) {
    filenames.push(...day.images.map(i => i.filename));
    for (const attraction of day.attractions) {
      filenames.push(...attraction.images.map(i => i.filename));
    }
    for (const connection of day.connections) {
      filenames.push(...connection.images.map(i => i.filename));
    }
  }
  return filenames;
}

interface TripFixture {
  folder: string;
  data: TripBackupData;
  /** Filenames to actually write under images/. Defaults to every referenced image. */
  imagesToInclude?: string[];
  skipDataJson?: boolean;
}

/** A minimal single-trip manifest matching `data`, for tests that build a zip by hand. */
function defaultManifestFor(data: TripBackupData): BackupManifest {
  return {
    formatVersion: 1,
    exportedAt: '2024-01-01T00:00:00.000Z',
    tripCount: 1,
    trips: [
      {
        originalTripId: data.trip.id,
        folder: 'trip_1',
        title: data.trip.title,
      },
    ],
  };
}

interface BuildZipOptions {
  /** A manifest payload to serialize as-is, or a sentinel to corrupt/omit it. */
  manifest?: unknown;
  trips?: TripFixture[];
  /** When set, the manifest declares `includesTemplate: true`. */
  includesTemplate?: boolean;
  template?: ChecklistTemplate;
  skipTemplateJson?: boolean;
}

/** Builds a real backup zip buffer (via adm-zip) for exercising parseBackupZip. */
function buildZip({
  manifest,
  trips,
  includesTemplate,
  template,
  skipTemplateJson,
}: BuildZipOptions = {}): Buffer {
  const zip = new AdmZip();
  const tripFixtures = trips ?? [{ folder: 'trip_1', data: sampleTripData() }];

  // Built lazily so fixtures with deliberately malformed data.json (e.g. no
  // `trip` key) can be used together with an explicit manifest.
  const buildDefaultManifest = (): BackupManifest => ({
    formatVersion: 1,
    exportedAt: '2024-01-01T00:00:00.000Z',
    tripCount: tripFixtures.length,
    trips: tripFixtures.map(t => ({
      originalTripId: t.data.trip.id,
      folder: t.folder,
      title: t.data.trip.title,
    })),
    ...(includesTemplate ? { includesTemplate: true } : {}),
  });

  if (manifest === 'missing') {
    // Intentionally omit manifest.json entirely.
  } else if (manifest === 'malformed') {
    zip.addFile('manifest.json', Buffer.from('{not valid json', 'utf-8'));
  } else {
    zip.addFile(
      'manifest.json',
      Buffer.from(JSON.stringify(manifest ?? buildDefaultManifest()), 'utf-8'),
    );
  }

  for (const trip of tripFixtures) {
    if (trip.skipDataJson) {
      // Intentionally omit data.json for this trip.
    } else {
      zip.addFile(
        `trips/${trip.folder}/data.json`,
        Buffer.from(JSON.stringify(trip.data), 'utf-8'),
      );
    }

    const filenames = trip.imagesToInclude ?? collectAllFilenames(trip.data);
    for (const filename of filenames) {
      zip.addFile(
        `trips/${trip.folder}/images/${filename}`,
        Buffer.from(`bytes-${filename}`, 'utf-8'),
      );
    }
  }

  if (includesTemplate) {
    if (skipTemplateJson) {
      // Intentionally omit template.json entirely.
    } else {
      zip.addFile(
        'template.json',
        Buffer.from(JSON.stringify(template ?? makeTemplate()), 'utf-8'),
      );
    }
  }

  return zip.toBuffer();
}

describe('parseBackupZip', () => {
  const zipWithCategories = (categoriesJson?: unknown): Buffer => {
    const zip = new AdmZip(
      buildZip({
        manifest: {
          ...defaultManifestFor(sampleTripData()),
          includesCategories: true,
        },
      }),
    );
    if (categoriesJson !== undefined) {
      zip.addFile(
        'categories.json',
        Buffer.from(JSON.stringify(categoriesJson), 'utf-8'),
      );
    }
    return zip.toBuffer();
  };
  const categories = [{ id: 1, name: '餐廳', emoji: '🍜' }];

  it('parses categories.json when the manifest announces it', () => {
    const result = parseBackupZip(zipWithCategories({ categories }));

    expect(result.categories).toEqual(categories);
  });

  it.each([
    {
      name: 'a missing categories.json',
      json: undefined,
      message: /categories\.json missing or unreadable/,
    },
    {
      name: 'a malformed category',
      json: { categories: [{ id: 1, name: '餐廳' }] },
      message: /categories\[0\]\.emoji/,
    },
  ])('rejects $name', ({ json, message }) => {
    expect(() => parseBackupZip(zipWithCategories(json))).toThrow(message);
  });

  it('parses a valid backup and reads every referenced image into imageBuffers', () => {
    const result = parseBackupZip(buildZip());

    expect(result.manifest.tripCount).toBe(1);
    expect(result.template).toBeNull();
    expect(result.trips).toHaveLength(1);

    const [trip] = result.trips;
    expect(trip.folder).toBe('trip_1');
    expect(trip.originalTripId).toBe(1);
    expect(trip.data).toEqual(sampleTripData());
    expect(trip.imageBuffers.get('trip1.jpg')?.toString()).toBe(
      'bytes-trip1.jpg',
    );
    expect(trip.imageBuffers.get('attr1.jpg')?.toString()).toBe(
      'bytes-attr1.jpg',
    );
  });

  it('throws when the buffer is not a valid zip archive', () => {
    expect(() => parseBackupZip(Buffer.from('not a zip file'))).toThrow(
      BackupValidationError,
    );
    expect(() => parseBackupZip(Buffer.from('not a zip file'))).toThrow(
      /not a valid zip archive/,
    );
    expect(mockLogger.warn).toHaveBeenCalledWith(
      'Rejected backup upload: not a valid zip archive',
      expect.objectContaining({ bufferSize: 'not a zip file'.length }),
    );
  });

  it('throws when manifest.json is missing', () => {
    expect(() => parseBackupZip(buildZip({ manifest: 'missing' }))).toThrow(
      /manifest\.json missing or unreadable/,
    );
  });

  it('throws when manifest.json is malformed JSON', () => {
    expect(() => parseBackupZip(buildZip({ manifest: 'malformed' }))).toThrow(
      /manifest\.json missing or unreadable/,
    );
  });

  it('throws when the format version is unsupported', () => {
    const manifest = {
      formatVersion: 2,
      exportedAt: '2024-01-01T00:00:00.000Z',
      tripCount: 1,
      trips: [{ originalTripId: 1, folder: 'trip_1', title: 'Trip' }],
    };

    expect(() => parseBackupZip(buildZip({ manifest }))).toThrow(
      /Unsupported backup format version: 2/,
    );
    expect(mockLogger.warn).toHaveBeenCalledWith(
      'Rejected backup upload: unsupported format version',
      { receivedVersion: 2, expectedVersion: 1 },
    );
  });

  it('throws when manifest.trips is not an array', () => {
    const manifest = {
      formatVersion: 1,
      exportedAt: '2024-01-01T00:00:00.000Z',
      tripCount: 1,
      trips: 'not-an-array',
    };

    expect(() => parseBackupZip(buildZip({ manifest }))).toThrow(
      /manifest\.trips is missing or malformed/,
    );
  });

  it("throws when a trip's data.json is missing", () => {
    const zip = buildZip({
      trips: [{ folder: 'trip_1', data: sampleTripData(), skipDataJson: true }],
    });

    expect(() => parseBackupZip(zip)).toThrow(
      /trips\/trip_1\/data\.json missing or unreadable/,
    );
  });

  it('rejects the whole backup and reports which images are missing for one trip', () => {
    const zip = buildZip({
      trips: [
        {
          folder: 'trip_1',
          data: sampleTripData(),
          imagesToInclude: ['trip1.jpg'], // attr1.jpg intentionally omitted
        },
      ],
    });

    const err = captureValidationError(() => parseBackupZip(zip));

    expect(err.message).toBe(
      'Backup file is incomplete: 1 image file(s) missing',
    );
    expect(err.details).toEqual({
      trips: [
        { folder: 'trip_1', title: 'Trip', missingFilenames: ['attr1.jpg'] },
      ],
    });
    expect(mockLogger.warn).toHaveBeenCalledWith(
      'Rejected backup upload: incomplete, missing image files',
      expect.objectContaining({ totalMissing: 1 }),
    );
  });

  it('parses template.json when manifest.includesTemplate is true', () => {
    const template = makeTemplate();
    const result = parseBackupZip(
      buildZip({ includesTemplate: true, template }),
    );

    expect(result.template).toEqual(template);
  });

  it('throws when includesTemplate is true but template.json is missing', () => {
    const zip = buildZip({ includesTemplate: true, skipTemplateJson: true });

    expect(() => parseBackupZip(zip)).toThrow(
      /template\.json missing or unreadable/,
    );
  });

  describe('zip bomb guard', () => {
    /** 1 MB over MAX_ENTRY_UNCOMPRESSED_BYTES (20 MB), declared in the zip without allocating it. */
    const OVERSIZED_DECLARED_BYTES = 21 * 1024 * 1024;

    /**
     * Rewrites the uncompressed-size field of one entry's central directory
     * record, which is the only place the production guard reads it from.
     * A central directory record starts with the signature `PK\x01\x02`; the
     * uncompressed size (UInt32LE) is at offset 24, the name length (UInt16LE)
     * at offset 28, and the name itself at offset 46.
     */
    function declareUncompressedSize(
      zipBuffer: Buffer,
      entryName: string,
      size: number,
    ): Buffer {
      const patched = Buffer.from(zipBuffer);
      const signature = Buffer.from([0x50, 0x4b, 0x01, 0x02]);
      let offset = patched.indexOf(signature);
      while (offset !== -1) {
        const nameLength = patched.readUInt16LE(offset + 28);
        const name = patched
          .subarray(offset + 46, offset + 46 + nameLength)
          .toString('utf-8');
        if (name === entryName) {
          patched.writeUInt32LE(size, offset + 24);
          return patched;
        }
        offset = patched.indexOf(signature, offset + 1);
      }
      throw new Error(`Central directory record not found for ${entryName}`);
    }

    it('rejects a data.json entry whose declared uncompressed size exceeds the cap', () => {
      const zip = new AdmZip();
      zip.addFile(
        'manifest.json',
        Buffer.from(
          JSON.stringify(defaultManifestFor(sampleTripData())),
          'utf-8',
        ),
      );
      zip.addFile('trips/trip_1/data.json', Buffer.from('{}', 'utf-8'));

      const bomb = declareUncompressedSize(
        zip.toBuffer(),
        'trips/trip_1/data.json',
        OVERSIZED_DECLARED_BYTES,
      );

      expect(() => parseBackupZip(bomb)).toThrow(
        /"trips\/trip_1\/data\.json" is too large \(\d+ bytes uncompressed\)/,
      );
    });

    it('rejects an image entry whose declared uncompressed size exceeds the cap', () => {
      const zip = new AdmZip();
      const data = sampleTripData();
      zip.addFile(
        'manifest.json',
        Buffer.from(JSON.stringify(defaultManifestFor(data)), 'utf-8'),
      );
      zip.addFile(
        'trips/trip_1/data.json',
        Buffer.from(JSON.stringify(data), 'utf-8'),
      );
      zip.addFile(
        'trips/trip_1/images/trip1.jpg',
        Buffer.from('bytes-trip1.jpg', 'utf-8'),
      );
      zip.addFile(
        'trips/trip_1/images/attr1.jpg',
        Buffer.from('bytes-attr1.jpg', 'utf-8'),
      );

      const bomb = declareUncompressedSize(
        zip.toBuffer(),
        'trips/trip_1/images/trip1.jpg',
        OVERSIZED_DECLARED_BYTES,
      );

      expect(() => parseBackupZip(bomb)).toThrow(
        /"trips\/trip_1\/images\/trip1\.jpg" is too large \(\d+ bytes uncompressed\)/,
      );
    });

    /** Number of max-size padding entries whose declared sizes alone fill the total cap. */
    const entriesAtTotalCap = Math.floor(
      MAX_TOTAL_UNCOMPRESSED_BYTES / MAX_ENTRY_UNCOMPRESSED_BYTES,
    );

    it.each([
      {
        name: 'accepts entries that stay under the total cap',
        paddingEntries: entriesAtTotalCap - 1,
        expectedError: null,
      },
      {
        name: 'rejects entries that together exceed the total cap',
        paddingEntries: entriesAtTotalCap + 1,
        expectedError: expect.stringMatching(
          /total uncompressed size \(\d+ bytes\) exceeds the \d+ byte limit/,
        ),
      },
    ])('$name', ({ paddingEntries, expectedError }) => {
      const zip = new AdmZip(buildZip());
      const paddingNames = Array.from(
        { length: paddingEntries },
        (_, i) => `padding/${i}.bin`,
      );
      for (const name of paddingNames) {
        zip.addFile(name, Buffer.from('x', 'utf-8'));
      }
      const patched = paddingNames.reduce(
        (buffer, name) =>
          declareUncompressedSize(buffer, name, MAX_ENTRY_UNCOMPRESSED_BYTES),
        zip.toBuffer(),
      );

      let thrownMessage: string | null = null;
      try {
        parseBackupZip(patched);
      } catch (err) {
        thrownMessage = (err as Error).message;
      }

      expect(thrownMessage).toEqual(expectedError);
    });
  });

  it.each([
    {
      name: 'a trip title that is not a string',
      trips: [
        {
          folder: 'trip_1',
          data: {
            ...sampleTripData(),
            trip: { ...sampleTripData().trip, title: 42 },
          },
        },
      ],
      expected:
        'Invalid backup file: trips/trip_1/data.json has a missing or invalid "trip.title" field',
    },
    {
      name: 'missing content.days',
      trips: [
        {
          folder: 'trip_1',
          data: { ...sampleTripData(), content: { tripId: 1 } },
          imagesToInclude: [],
        },
      ],
      expected:
        'Invalid backup file: trips/trip_1/data.json has a missing or invalid "content.days" field',
    },
    {
      name: 'a data.json that is not a JSON object',
      trips: [{ folder: 'trip_1', data: [], imagesToInclude: [] }],
      expected:
        'Invalid backup file: trips/trip_1/data.json is not a JSON object',
    },
  ])(
    'rejects a structurally invalid data.json: $name',
    ({ trips, expected }) => {
      const zip = buildZip({
        manifest: {
          formatVersion: 1,
          exportedAt: '2024-01-01T00:00:00.000Z',
          tripCount: 1,
          trips: [{ originalTripId: 1, folder: 'trip_1', title: 'Trip' }],
        },
        trips: trips as unknown as TripFixture[],
      });

      const err = captureValidationError(() => parseBackupZip(zip));

      expect(err.message).toBe(expected);
    },
  );

  it('rejects a structurally invalid template.json', () => {
    const template = {
      categories: [{ name: 'Documents', items: [{ name: 'Passport' }] }],
    } as unknown as ChecklistTemplate;
    const zip = buildZip({ includesTemplate: true, template });

    expect(() => parseBackupZip(zip)).toThrow(
      'Invalid backup file: template.json has a missing or invalid "categories[0].items[0].quantity" field',
    );
  });

  it('rejects a manifest trip entry with a missing folder', () => {
    const manifest = {
      formatVersion: 1,
      exportedAt: '2024-01-01T00:00:00.000Z',
      tripCount: 1,
      trips: [{ originalTripId: 1, title: 'Trip' }],
    };

    expect(() => parseBackupZip(buildZip({ manifest }))).toThrow(
      /manifest\.trips is missing or malformed/,
    );
  });

  it('collects missing images across every trip before throwing, not just the first', () => {
    const tripA = sampleTripData({ id: 1, title: 'Trip A' });
    const tripB = sampleTripData({ id: 2, title: 'Trip B' });
    const zip = buildZip({
      trips: [
        { folder: 'trip_1', data: tripA, imagesToInclude: [] },
        { folder: 'trip_2', data: tripB, imagesToInclude: ['trip1.jpg'] },
      ],
    });

    const err = captureValidationError(() => parseBackupZip(zip));

    expect(err.message).toBe(
      'Backup file is incomplete: 3 image file(s) missing',
    );
    expect(err.details).toEqual({
      trips: [
        {
          folder: 'trip_1',
          title: 'Trip A',
          missingFilenames: ['trip1.jpg', 'attr1.jpg'],
        },
        {
          folder: 'trip_2',
          title: 'Trip B',
          missingFilenames: ['attr1.jpg'],
        },
      ],
    });
  });
});
