import { FIELD_LIMITS, type UpdateDayBody } from '@tripdeck/shared';
import type { Request, Response } from 'express';

import { createLogger } from '../../logger';
import * as tripRepo from '../../repositories/trip';
import { findTooLongField } from '../../validation/fieldLimits';
import { idParam } from '../params';

const logger = createLogger('day');

/** Outcome of validating a day update body. */
type ParsedDay = { data: UpdateDayBody } | { error: string };

/**
 * Validates and normalises a day update body: notes and location names are
 * trimmed, and blank notes become null. The length limit applies to the
 * trimmed name, since that is what gets stored.
 *
 * @param body - Raw request body.
 * @returns The data to store, or a client-facing error message.
 */
function parseDayBody(body: unknown): ParsedDay {
  const { notes, locations } = (body ?? {}) as Record<string, unknown>;

  if (notes !== undefined && notes !== null && typeof notes !== 'string') {
    return { error: 'notes must be a string' };
  }
  if (!Array.isArray(locations)) {
    return { error: 'locations must be an array' };
  }

  const names: string[] = [];
  for (const location of locations) {
    if (typeof location !== 'string' || !location.trim()) {
      return { error: 'location name is required' };
    }
    names.push(location.trim());
  }
  const tooLong = findTooLongField(
    names.map(name => ['name', name, FIELD_LIMITS.name]),
  );
  if (tooLong) {
    return { error: tooLong };
  }

  return { data: { notes: notes?.trim() || null, locations: names } };
}

export async function updateDay(req: Request, res: Response): Promise<void> {
  /* #swagger.tags = ['Trips']
     #swagger.summary = 'Replace the notes and locations of a day'
     #swagger.responses[400] = { description: 'notes or locations is invalid' } */
  const tripId = idParam(req, 'tripId');
  const dayId = idParam(req, 'dayId');

  const parsed = parseDayBody(req.body);
  if ('error' in parsed) {
    logger.warn('Rejected update-day request', {
      tripId,
      dayId,
      error: parsed.error,
    });
    res.status(400).json({ error: parsed.error });
    return;
  }

  const day = await tripRepo.findDayByIdAndTripId(tripId, dayId);
  if (!day) {
    logger.warn('Update-day rejected: day not found', { tripId, dayId });
    res.status(404).json({ error: 'Day not found' });
    return;
  }

  await tripRepo.updateDay(dayId, parsed.data);
  logger.info('Day updated', {
    tripId,
    dayId,
    notesLength: parsed.data.notes?.length ?? 0,
    locationCount: parsed.data.locations.length,
  });
  res.status(204).send();
}
