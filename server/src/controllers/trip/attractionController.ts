import type {
  CreateAttractionBody,
  MoveAttractionBody,
  ReorderAttractionsBody,
  UpdateAttractionBody,
} from '@tripdeck/shared';
import type { Request, Response } from 'express';

import { createLogger } from '../../logger';
import * as attractionRepo from '../../repositories/attraction';
import * as categoryRepo from '../../repositories/attractionCategory/attractionCategoryRepository';
import * as tripRepo from '../../repositories/trip';
import { parseId } from '../../utils/parseId';
import { idParam } from '../params';

import {
  findAttractionBodyError,
  INVALID_CATEGORY_ERROR,
  isIntegerAtLeast,
  ORDERED_IDS_MISMATCH_ERROR,
  resolveOrderedIds,
} from './attractionValidation';

const logger = createLogger('attraction');

/**
 * Validates the body of an add-attraction request, answering 400 itself when
 * it is invalid.
 *
 * @returns The body, or null once the error response has been sent.
 */
function readCreateBody(
  req: Request,
  res: Response,
  logContext: Record<string, unknown>,
): CreateAttractionBody | null {
  const body = (req.body ?? {}) as CreateAttractionBody;
  if (!body.name) {
    logger.warn('Rejected add-attraction request with no name', logContext);
    res.status(400).json({ error: 'name is required' });
    return null;
  }
  const bodyError = findAttractionBodyError({ ...body });
  if (bodyError) {
    logger.warn('Rejected add-attraction request: invalid body', {
      ...logContext,
      error: bodyError,
    });
    res.status(400).json({ error: bodyError });
    return null;
  }
  return body;
}

/**
 * Answers 400 when an attraction body names a category that does not exist.
 * A missing or null `categoryId` is always accepted.
 *
 * @returns True once the error response has been sent.
 */
async function rejectUnknownCategory(
  res: Response,
  categoryId: number | null | undefined,
  logContext: Record<string, unknown>,
): Promise<boolean> {
  if (categoryId === undefined || categoryId === null) {
    return false;
  }
  if (await categoryRepo.getCategory(categoryId)) {
    return false;
  }
  logger.warn('Rejected attraction request: unknown category', {
    ...logContext,
    categoryId,
  });
  res.status(400).json({ error: INVALID_CATEGORY_ERROR });
  return true;
}

export async function addAttraction(
  req: Request,
  res: Response,
): Promise<void> {
  /* #swagger.tags = ['Attractions']
     #swagger.summary = 'Add an attraction to a day'
     #swagger.responses[201] = {
       description: 'Attraction created',
       content: {
         'application/json': {
           schema: {
             type: 'object',
             properties: {
               id: { type: 'integer', example: 1 },
               name: { type: 'string', example: '伏見稻荷大社' },
               categoryId: { type: 'integer', nullable: true, example: 1 },
               googleMapUrl: { type: 'string', nullable: true, example: null },
               notes: { type: 'string', nullable: true, example: '建議早上前往' },
               nearbyAttractions: { type: 'string', nullable: true, example: '伏見夢百衆' },
               startTime: { type: 'string', nullable: true, example: '09:00' },
               endTime: { type: 'string', nullable: true, example: '11:00' },
               referenceWebsites: { type: 'array', items: { type: 'string' }, example: ['https://inari.jp/'] },
               sortOrder: { type: 'integer', example: 0 }
             }
           }
         }
       }
     }
     #swagger.responses[400] = { description: 'Missing name, malformed referenceWebsites, unknown categoryId, or a field exceeding its maximum length' } */
  const tripId = idParam(req, 'tripId');
  const dayId = idParam(req, 'dayId');

  const body = readCreateBody(req, res, { tripId, dayId });
  if (!body) {
    return;
  }

  const day = await tripRepo.findDayByIdAndTripId(tripId, dayId);
  if (!day) {
    logger.warn('Add-attraction rejected: day not found', {
      tripId,
      dayId,
    });
    res.status(404).json({ error: 'Day not found' });
    return;
  }
  if (await rejectUnknownCategory(res, body.categoryId, { tripId, dayId })) {
    return;
  }

  const attraction = await attractionRepo.create(tripId, dayId, body);
  logger.info('Attraction created', {
    tripId,
    dayId,
    attractionId: attraction.id,
  });
  res.status(201).json(attraction);
}

export async function addUnscheduledAttraction(
  req: Request,
  res: Response,
): Promise<void> {
  /* #swagger.tags = ['Attractions']
     #swagger.summary = 'Add an attraction that is not scheduled on any day'
     #swagger.description = 'The attraction is appended to the trip\'s unscheduled list.'
     #swagger.responses[201] = { description: 'Attraction created' }
     #swagger.responses[400] = { description: 'Missing name, malformed referenceWebsites, unknown categoryId, or a field exceeding its maximum length' }
     #swagger.responses[404] = { description: 'Trip not found' } */
  const tripId = idParam(req, 'tripId');

  const body = readCreateBody(req, res, { tripId });
  if (!body) {
    return;
  }

  if (!(await tripRepo.tripExists(tripId))) {
    logger.warn('Add-attraction rejected: trip not found', { tripId });
    res.status(404).json({ error: 'Trip not found' });
    return;
  }
  if (await rejectUnknownCategory(res, body.categoryId, { tripId })) {
    return;
  }

  const attraction = await attractionRepo.create(tripId, null, body);
  logger.info('Unscheduled attraction created', {
    tripId,
    attractionId: attraction.id,
  });
  res.status(201).json(attraction);
}

export async function updateAttraction(
  req: Request,
  res: Response,
): Promise<void> {
  /* #swagger.tags = ['Attractions']
     #swagger.summary = 'Update an attraction'
     #swagger.responses[200] = {
       description: 'Attraction updated',
       content: {
         'application/json': {
           schema: {
             type: 'object',
             properties: {
               id: { type: 'integer', example: 1 },
               name: { type: 'string', example: '伏見稻荷大社' },
               categoryId: { type: 'integer', nullable: true, example: 1 },
               googleMapUrl: { type: 'string', nullable: true, example: null },
               notes: { type: 'string', nullable: true, example: '建議早上前往' },
               nearbyAttractions: { type: 'string', nullable: true, example: '伏見夢百衆' },
               startTime: { type: 'string', nullable: true, example: '09:00' },
               endTime: { type: 'string', nullable: true, example: '11:00' },
               referenceWebsites: { type: 'array', items: { type: 'string' }, example: ['https://inari.jp/'] },
               sortOrder: { type: 'integer', example: 0 }
             }
           }
         }
       }
     }
     #swagger.responses[400] = { description: 'Malformed referenceWebsites, unknown categoryId, or a field exceeding its maximum length' } */
  const tripId = idParam(req, 'tripId');
  const attractionId = idParam(req, 'attractionId');

  const body = (req.body ?? {}) as UpdateAttractionBody;
  const bodyError = findAttractionBodyError({ ...body });
  if (bodyError) {
    logger.warn('Rejected update-attraction request: invalid body', {
      tripId,
      attractionId,
      error: bodyError,
    });
    res.status(400).json({ error: bodyError });
    return;
  }

  const belongs = await attractionRepo.verifyBelongsToTrip(
    attractionId,
    tripId,
  );
  if (!belongs) {
    logger.warn('Update-attraction rejected: attraction not found', {
      tripId,
      attractionId,
    });
    res.status(404).json({ error: 'Attraction not found' });
    return;
  }
  if (
    await rejectUnknownCategory(res, body.categoryId, { tripId, attractionId })
  ) {
    return;
  }

  const updated = await attractionRepo.update(attractionId, body);
  if (!updated) {
    logger.warn('Update-attraction rejected: attraction not found on update', {
      tripId,
      attractionId,
    });
    res.status(404).json({ error: 'Attraction not found' });
    return;
  }
  res.json(updated);
}

export async function deleteAttraction(
  req: Request,
  res: Response,
): Promise<void> {
  /* #swagger.tags = ['Attractions']
     #swagger.summary = 'Delete an attraction' */
  const tripId = idParam(req, 'tripId');
  const attractionId = idParam(req, 'attractionId');

  const belongs = await attractionRepo.verifyBelongsToTrip(
    attractionId,
    tripId,
  );
  if (!belongs) {
    logger.warn('Delete-attraction rejected: attraction not found', {
      tripId,
      attractionId,
    });
    res.status(404).json({ error: 'Attraction not found' });
    return;
  }

  await attractionRepo.deleteById(attractionId);
  logger.info('Attraction deleted', { tripId, attractionId });
  res.status(204).send();
}

export async function duplicateAttraction(
  req: Request,
  res: Response,
): Promise<void> {
  /* #swagger.tags = ['Attractions']
     #swagger.summary = 'Duplicate an attraction to the end of its day (or of the unscheduled list)' */
  const tripId = idParam(req, 'tripId');
  const attractionId = idParam(req, 'attractionId');

  const belongs = await attractionRepo.verifyBelongsToTrip(
    attractionId,
    tripId,
  );
  if (!belongs) {
    logger.warn('Duplicate-attraction rejected: attraction not found', {
      tripId,
      attractionId,
    });
    res.status(404).json({ error: 'Attraction not found' });
    return;
  }

  const dayId = await attractionRepo.getDayIdForAttraction(attractionId);
  const copy = await attractionRepo.duplicate(attractionId, dayId);
  logger.info('Attraction duplicated', {
    tripId,
    dayId,
    sourceAttractionId: attractionId,
    newAttractionId: copy.id,
  });
  res.status(201).json(copy);
}

/**
 * Validates and applies a reorder request for one list of attractions,
 * answering the request itself.
 *
 * @param dayId - The day being reordered, or null for the unscheduled list.
 */
async function reorderList(
  req: Request,
  res: Response,
  tripId: number,
  dayId: number | null,
): Promise<void> {
  const body = (req.body ?? {}) as Partial<ReorderAttractionsBody>;
  const resolution = resolveOrderedIds(body.orderedIds);
  if (!resolution.ok) {
    logger.warn('Rejected reorder-attractions request: invalid orderedIds', {
      tripId,
      dayId,
      error: resolution.error,
    });
    res.status(400).json({ error: resolution.error });
    return;
  }
  const { orderedIds } = resolution;

  if (dayId === null) {
    if (!(await tripRepo.tripExists(tripId))) {
      logger.warn('Reorder-attractions rejected: trip not found', { tripId });
      res.status(404).json({ error: 'Trip not found' });
      return;
    }
  } else if (!(await tripRepo.findDayByIdAndTripId(tripId, dayId))) {
    logger.warn('Reorder-attractions rejected: day not found', {
      tripId,
      dayId,
    });
    res.status(404).json({ error: 'Day not found' });
    return;
  }

  const result = await attractionRepo.updateOrder(tripId, dayId, orderedIds);
  if (result === 'invalid_order') {
    logger.warn('Reorder-attractions rejected: ids do not match the list', {
      tripId,
      dayId,
      count: orderedIds.length,
    });
    res.status(400).json({ error: ORDERED_IDS_MISMATCH_ERROR });
    return;
  }
  logger.info('Attractions reordered', {
    tripId,
    dayId,
    count: orderedIds.length,
  });
  res.status(204).send();
}

export async function reorderAttractions(
  req: Request,
  res: Response,
): Promise<void> {
  /* #swagger.tags = ['Attractions']
     #swagger.summary = 'Reorder attractions within a day'
     #swagger.description = 'orderedIds must list every attraction of the day exactly once.'
     #swagger.responses[204] = { description: 'Attractions reordered' }
     #swagger.responses[400] = { description: 'orderedIds is not an array of positive integers, or does not list every attraction of the day exactly once' }
     #swagger.responses[404] = { description: 'Day not found' } */
  const tripId = idParam(req, 'tripId');
  const dayId = idParam(req, 'dayId');
  await reorderList(req, res, tripId, dayId);
}

export async function reorderUnscheduledAttractions(
  req: Request,
  res: Response,
): Promise<void> {
  /* #swagger.tags = ['Attractions']
     #swagger.summary = 'Reorder the trip\'s unscheduled attractions'
     #swagger.description = 'orderedIds must list every unscheduled attraction of the trip exactly once.'
     #swagger.responses[204] = { description: 'Attractions reordered' }
     #swagger.responses[400] = { description: 'orderedIds is not an array of positive integers, or does not list every unscheduled attraction exactly once' }
     #swagger.responses[404] = { description: 'Trip not found' } */
  const tripId = idParam(req, 'tripId');
  await reorderList(req, res, tripId, null);
}

export async function moveAttraction(
  req: Request,
  res: Response,
): Promise<void> {
  /* #swagger.tags = ['Attractions']
     #swagger.summary = 'Move an attraction to a position in another (or the same) day, or to the unscheduled list'
     #swagger.description = 'Keeps the attraction id, so images, websites, times and geo stay attached. Connections whose endpoints are no longer adjacent in the source or target day are deleted. A same-day target behaves as a reorder. index is 0-based and clamped to the end of the day.'
     #swagger.requestBody = {
       required: true,
       content: {
         'application/json': {
           schema: {
             type: 'object',
             required: ['dayId', 'index'],
             properties: {
               dayId: { type: 'integer', nullable: true, example: 2, description: 'Target day, or null to make the attraction unscheduled' },
               index: { type: 'integer', minimum: 0, example: 0 }
             }
           }
         }
       }
     }
     #swagger.responses[204] = { description: 'Attraction moved' }
     #swagger.responses[400] = { description: 'Invalid tripId, attractionId, dayId or index' }
     #swagger.responses[404] = { description: 'Attraction or day not found' } */
  const tripId = idParam(req, 'tripId');
  const attractionId = idParam(req, 'attractionId');
  const body = req.body as MoveAttractionBody;
  const dayId = body.dayId === null ? null : parseId(body.dayId);
  if (
    (body.dayId !== null && dayId === null) ||
    !isIntegerAtLeast(body.index, 0)
  ) {
    logger.warn('Rejected move-attraction request: invalid input', {
      tripId,
      attractionId,
      dayId: body.dayId,
      index: body.index,
    });
    res.status(400).json({
      error:
        'dayId must be a positive integer or null and index a non-negative integer',
    });
    return;
  }

  const result = await attractionRepo.moveToDay(
    tripId,
    attractionId,
    dayId,
    body.index,
  );
  if (result === 'attraction_not_found') {
    logger.warn('Move-attraction rejected: attraction not found', {
      tripId,
      attractionId,
    });
    res.status(404).json({ error: 'Attraction not found' });
    return;
  }
  if (result === 'day_not_found') {
    logger.warn('Move-attraction rejected: day not found', {
      tripId,
      dayId,
    });
    res.status(404).json({ error: 'Day not found' });
    return;
  }

  logger.info('Attraction moved', {
    tripId,
    attractionId,
    dayId,
    index: body.index,
  });
  res.status(204).send();
}
