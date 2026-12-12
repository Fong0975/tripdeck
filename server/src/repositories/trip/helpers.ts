import type { Trip, TripCoverChoice, UploadedImage } from '@tripdeck/shared';

import { TripRow } from './types';

export function toDateString(d: Date | string): string {
  if (typeof d === 'string') {
    return d.slice(0, 10);
  }
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function toISOString(d: Date | string): string {
  if (typeof d === 'string') {
    return new Date(d).toISOString();
  }
  return d.toISOString();
}

/** The values of a trip row's `cover_image_id` and `cover_random` columns. */
export type CoverColumns = Pick<TripRow, 'cover_image_id' | 'cover_random'>;

/**
 * Maps a cover choice to the columns that store it.
 *
 * @param cover - The chosen cover.
 * @returns The column values.
 */
export function toCoverColumns(cover: TripCoverChoice): CoverColumns {
  return {
    cover_image_id: typeof cover === 'number' ? cover : null,
    cover_random: cover === 'random' ? 1 : 0,
  };
}

/**
 * Reads the cover choice stored in a trip row. A chosen image that has since
 * been deleted counts as `'auto'`.
 *
 * @param row - The cover columns of the trip.
 * @param images - The trip's current images.
 * @returns The effective cover choice.
 */
function toCoverChoice(
  row: CoverColumns,
  images: UploadedImage[],
): TripCoverChoice {
  if (row.cover_random) {
    return 'random';
  }
  const image = images.find(({ id }) => id === row.cover_image_id);
  return image ? image.id : 'auto';
}

export function toTripResponse(
  row: TripRow,
  images: UploadedImage[] = [],
): Trip {
  return {
    id: row.id,
    title: row.title,
    destination: row.destination,
    startDate: toDateString(row.start_date),
    endDate: toDateString(row.end_date),
    description: row.description,
    createdAt: toISOString(row.created_at),
    images,
    cover: toCoverChoice(row, images),
  };
}

/**
 * Returns all dates between startDate and endDate inclusive, as YYYY-MM-DD strings.
 * Used to auto-generate trip days on creation.
 *
 * Date-only strings are parsed as UTC midnight, so stepping must also use the
 * UTC accessors; local `setDate` would shift by the host's DST offset and can
 * skip or repeat a date.
 *
 * @param startDate - First date, `YYYY-MM-DD`.
 * @param endDate - Last date, `YYYY-MM-DD`.
 * @returns Every date in the range, or an empty array when end < start.
 */
export function getDatesInRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const current = new Date(startDate);
  const end = new Date(endDate);
  while (current <= end) {
    dates.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}
