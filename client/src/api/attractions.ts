import type {
  CreateAttractionBody,
  UpdateAttractionBody,
} from '@tripdeck/shared';

import type { Attraction } from '@/types';

import { api, json } from './client';

/**
 * Creates an attraction at the end of a day, or of the trip's unscheduled
 * list when `dayId` is null.
 *
 * @param tripId - Trip the attraction belongs to.
 * @param dayId - Day to add it to, or null to leave it unscheduled.
 * @param data - The new attraction's fields.
 */
export async function addAttraction(
  tripId: number,
  dayId: number | null,
  data: CreateAttractionBody,
): Promise<Attraction> {
  const url =
    dayId === null
      ? `/api/trips/${tripId}/attractions`
      : `/api/trips/${tripId}/days/${dayId}/attractions`;
  return api<Attraction>(url, { method: 'POST', ...json(data) });
}

export async function updateAttraction(
  tripId: number,
  attractionId: number,
  data: UpdateAttractionBody,
): Promise<Attraction> {
  return api<Attraction>(`/api/trips/${tripId}/attractions/${attractionId}`, {
    method: 'PUT',
    ...json(data),
  });
}

export async function deleteAttraction(
  tripId: number,
  attractionId: number,
): Promise<void> {
  await api<void>(`/api/trips/${tripId}/attractions/${attractionId}`, {
    method: 'DELETE',
  });
}

export async function duplicateAttraction(
  tripId: number,
  attractionId: number,
): Promise<Attraction> {
  return api<Attraction>(
    `/api/trips/${tripId}/attractions/${attractionId}/duplicate`,
    { method: 'POST' },
  );
}

/**
 * Saves the order of a day's attractions, or of the trip's unscheduled
 * attractions when `dayId` is null.
 *
 * @param tripId - Trip the attractions belong to.
 * @param dayId - Day being reordered, or null for the unscheduled list.
 * @param orderedIds - Every attraction id of that list, in the new order.
 */
export async function reorderAttractions(
  tripId: number,
  dayId: number | null,
  orderedIds: number[],
): Promise<void> {
  const url =
    dayId === null
      ? `/api/trips/${tripId}/attractions/unscheduled/order`
      : `/api/trips/${tripId}/days/${dayId}/attractions/order`;
  await api<void>(url, { method: 'PATCH', ...json({ orderedIds }) });
}

/**
 * Moves an attraction to a position in another (or the same) day, or to the
 * unscheduled list, keeping its id so images, times and geo stay attached.
 *
 * @param tripId - Trip the attraction belongs to.
 * @param attractionId - Attraction to move.
 * @param dayId - Target day, or null to make the attraction unscheduled.
 * @param index - 0-based position in the target list; the server clamps it.
 */
export async function moveAttraction(
  tripId: number,
  attractionId: number,
  dayId: number | null,
  index: number,
): Promise<void> {
  await api<void>(`/api/trips/${tripId}/attractions/${attractionId}/move`, {
    method: 'PATCH',
    ...json({ dayId, index }),
  });
}
