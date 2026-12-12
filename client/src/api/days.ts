import type { UpdateDayBody } from '@tripdeck/shared';

import { api, json } from './client';

/** Replaces a day's notes and locations in one request. */
export async function updateDay(
  tripId: number,
  dayId: number,
  data: UpdateDayBody,
): Promise<void> {
  await api<void>(`/api/trips/${tripId}/days/${dayId}`, {
    method: 'PUT',
    ...json(data),
  });
}
