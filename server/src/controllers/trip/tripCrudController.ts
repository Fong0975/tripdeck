import {
  type CreateTripBody,
  FIELD_LIMITS,
  type UpdateTripBody,
  type UploadedImage,
} from '@tripdeck/shared';
import type { Request, Response } from 'express';

import { createLogger } from '../../logger';
import * as tripRepo from '../../repositories/trip';
import { findTooLongField } from '../../validation/fieldLimits';
import {
  isTripCoverChoice,
  normalizeTripTitle,
  validateTripDates,
} from '../../validation/tripValidation';
import { idParam } from '../params';

const logger = createLogger('trip');

/**
 * Finds the first trip text field that does not fit its VARCHAR column.
 *
 * @param title - Normalised title being written, or undefined when unchanged.
 * @param destination - Raw destination from the request body.
 * @returns A client-facing error, or null when every field fits.
 */
function findTooLongTripField(
  title: string | undefined,
  destination: unknown,
): string | null {
  return findTooLongField([
    ['title', title, FIELD_LIMITS.name],
    ['destination', destination, FIELD_LIMITS.name],
  ]);
}

/**
 * Validates the cover of an update request.
 *
 * @param cover - Raw cover from the request body; undefined when unchanged.
 * @param images - The images of the trip being updated.
 * @returns A client-facing error, or null when the cover can be stored.
 */
function findInvalidCover(
  cover: unknown,
  images: UploadedImage[],
): string | null {
  if (cover === undefined) {
    return null;
  }
  if (!isTripCoverChoice(cover)) {
    return 'cover must be "auto", "random" or an image id';
  }
  if (typeof cover === 'number' && !images.some(({ id }) => id === cover)) {
    return 'cover must be an image of this trip';
  }
  return null;
}

export async function getTrips(_req: Request, res: Response): Promise<void> {
  /* #swagger.tags = ['Trips']
     #swagger.summary = 'List all trips'
     #swagger.responses[200] = {
       description: 'Array of trips',
       content: {
         'application/json': {
           schema: {
             type: 'array',
             items: {
               type: 'object',
               properties: {
                 id: { type: 'integer', example: 1 },
                 title: { type: 'string', example: '關西之旅' },
                 destination: { type: 'string', nullable: true, example: '大阪、京都、神戶' },
                 startDate: { type: 'string', format: 'date', example: '2024-05-10' },
                 endDate: { type: 'string', format: 'date', example: '2024-05-12' },
                 description: { type: 'string', nullable: true, example: null },
                 createdAt: { type: 'string', format: 'date-time', example: '2024-01-01T00:00:00.000Z' },
                 cover: { oneOf: [{ type: 'string', enum: ['auto', 'random'] }, { type: 'integer' }], example: 'auto' }
               }
             }
           }
         }
       }
     } */
  res.json(await tripRepo.findAll());
}

export async function getTrip(req: Request, res: Response): Promise<void> {
  /* #swagger.tags = ['Trips']
     #swagger.summary = 'Get a trip by ID'
     #swagger.responses[200] = {
       description: 'Trip found',
       content: {
         'application/json': {
           schema: {
             type: 'object',
             properties: {
               id: { type: 'integer', example: 1 },
               title: { type: 'string', example: '關西之旅' },
               destination: { type: 'string', nullable: true, example: '大阪、京都、神戶' },
               startDate: { type: 'string', format: 'date', example: '2024-05-10' },
               endDate: { type: 'string', format: 'date', example: '2024-05-12' },
               description: { type: 'string', nullable: true, example: null },
               createdAt: { type: 'string', format: 'date-time', example: '2024-01-01T00:00:00.000Z' },
               cover: { oneOf: [{ type: 'string', enum: ['auto', 'random'] }, { type: 'integer' }], example: 'auto' }
             }
           }
         }
       }
     }
     #swagger.responses[400] = { description: 'Invalid tripId' } */
  const tripId = idParam(req, 'tripId');
  const trip = await tripRepo.findById(tripId);
  if (!trip) {
    logger.warn('Get-trip rejected: trip not found', { tripId });
    res.status(404).json({ error: 'Trip not found' });
    return;
  }
  res.json(trip);
}

export async function createTrip(req: Request, res: Response): Promise<void> {
  /* #swagger.tags = ['Trips']
     #swagger.summary = 'Create a new trip'
     #swagger.responses[201] = {
       description: 'Trip created',
       content: {
         'application/json': {
           schema: {
             type: 'object',
             properties: {
               id: { type: 'integer', example: 1 },
               title: { type: 'string', example: '關西之旅' },
               destination: { type: 'string', nullable: true, example: '大阪、京都、神戶' },
               startDate: { type: 'string', format: 'date', example: '2024-05-10' },
               endDate: { type: 'string', format: 'date', example: '2024-05-12' },
               description: { type: 'string', nullable: true, example: null },
               createdAt: { type: 'string', format: 'date-time', example: '2024-01-01T00:00:00.000Z' },
               cover: { oneOf: [{ type: 'string', enum: ['auto', 'random'] }, { type: 'integer' }], example: 'auto' }
             }
           }
         }
       }
     }
     #swagger.responses[400] = { description: 'Missing or empty title, title or destination longer than 255 characters, invalid date format, endDate before startDate, or trip longer than 365 days' } */
  const body = req.body as CreateTripBody;
  if (!body.title || !body.startDate || !body.endDate) {
    logger.warn('Rejected create-trip request with missing fields', {
      hasTitle: !!body.title,
      hasStart: !!body.startDate,
      hasEnd: !!body.endDate,
    });
    res
      .status(400)
      .json({ error: 'title, startDate, and endDate are required' });
    return;
  }

  const title = normalizeTripTitle(body.title);
  if (!title) {
    logger.warn('Rejected create-trip request with an empty title');
    res.status(400).json({ error: 'title cannot be empty' });
    return;
  }

  const tooLong = findTooLongTripField(title, body.destination);
  if (tooLong) {
    logger.warn('Rejected create-trip request with a too long field', {
      reason: tooLong,
    });
    res.status(400).json({ error: tooLong });
    return;
  }

  const dateError = validateTripDates(body.startDate, body.endDate);
  if (dateError) {
    logger.warn('Rejected create-trip request with invalid dates', {
      startDate: body.startDate,
      endDate: body.endDate,
      reason: dateError,
    });
    res.status(400).json({ error: dateError });
    return;
  }

  const trip = await tripRepo.create({ ...body, title });
  logger.info('Trip created', { tripId: trip.id, title: trip.title });
  res.status(201).json(trip);
}

export async function updateTrip(req: Request, res: Response): Promise<void> {
  /* #swagger.tags = ['Trips']
     #swagger.summary = 'Update a trip'
     #swagger.responses[200] = {
       description: 'Trip updated',
       content: {
         'application/json': {
           schema: {
             type: 'object',
             properties: {
               id: { type: 'integer', example: 1 },
               title: { type: 'string', example: '關西之旅' },
               destination: { type: 'string', nullable: true, example: '大阪、京都、神戶' },
               startDate: { type: 'string', format: 'date', example: '2024-05-10' },
               endDate: { type: 'string', format: 'date', example: '2024-05-12' },
               description: { type: 'string', nullable: true, example: null },
               createdAt: { type: 'string', format: 'date-time', example: '2024-01-01T00:00:00.000Z' },
               cover: { oneOf: [{ type: 'string', enum: ['auto', 'random'] }, { type: 'integer' }], example: 'auto' }
             }
           }
         }
       }
     }
     #swagger.responses[400] = { description: 'Invalid tripId, empty title, title or destination longer than 255 characters, invalid date format, endDate before startDate, trip longer than 365 days, or a cover that is not "auto", "random" or an image of the trip' } */
  const tripId = idParam(req, 'tripId');
  const existing = await tripRepo.findById(tripId);
  if (!existing) {
    logger.warn('Update-trip rejected: trip not found', { tripId });
    res.status(404).json({ error: 'Trip not found' });
    return;
  }

  const body = req.body as UpdateTripBody;
  const title = 'title' in body ? normalizeTripTitle(body.title) : undefined;
  if (title === '') {
    logger.warn('Rejected update-trip request with an empty title', {
      tripId,
    });
    res.status(400).json({ error: 'title cannot be empty' });
    return;
  }

  const tooLong = findTooLongTripField(title, body.destination);
  if (tooLong) {
    logger.warn('Rejected update-trip request with a too long field', {
      tripId,
      reason: tooLong,
    });
    res.status(400).json({ error: tooLong });
    return;
  }

  if (body.startDate !== undefined || body.endDate !== undefined) {
    const effectiveStart = body.startDate ?? existing.startDate;
    const effectiveEnd = body.endDate ?? existing.endDate;
    const dateError = validateTripDates(effectiveStart, effectiveEnd);
    if (dateError) {
      logger.warn('Update-trip rejected: invalid dates', {
        tripId,
        startDate: effectiveStart,
        endDate: effectiveEnd,
        reason: dateError,
      });
      res.status(400).json({ error: dateError });
      return;
    }
  }

  const coverError = findInvalidCover(body.cover, existing.images);
  if (coverError) {
    logger.warn('Update-trip rejected: invalid cover', {
      tripId,
      reason: coverError,
    });
    res.status(400).json({ error: coverError });
    return;
  }

  const updated = await tripRepo.update(tripId, body);
  if (!updated) {
    logger.warn('Update-trip rejected: trip not found on update', {
      tripId,
    });
    res.status(404).json({ error: 'Trip not found' });
    return;
  }
  res.json(updated);
}

export async function deleteTrip(req: Request, res: Response): Promise<void> {
  /* #swagger.tags = ['Trips']
     #swagger.summary = 'Delete a trip'
     #swagger.responses[400] = { description: 'Invalid tripId' } */
  const tripId = idParam(req, 'tripId');
  const deleted = await tripRepo.deleteById(tripId);
  if (!deleted) {
    logger.warn('Delete-trip rejected: trip not found', { tripId });
    res.status(404).json({ error: 'Trip not found' });
    return;
  }
  logger.info('Trip deleted', { tripId });
  res.status(204).send();
}

export async function getTripContent(
  req: Request,
  res: Response,
): Promise<void> {
  /* #swagger.tags = ['Trips']
     #swagger.summary = 'Get full trip content (days, attractions, connections, unscheduled attractions)'
     #swagger.responses[200] = {
       description: 'Full trip content',
       content: {
         'application/json': {
           schema: {
             type: 'object',
             properties: {
               tripId: { type: 'integer', example: 1 },
               days: {
                 type: 'array',
                 items: {
                   type: 'object',
                   properties: {
                     id: { type: 'integer', example: 1 },
                     day: { type: 'integer', example: 1 },
                     date: { type: 'string', format: 'date', example: '2024-05-10' },
                     attractions: {
                       type: 'array',
                       items: {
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
                           sortOrder: { type: 'integer', example: 0 },
                           latitude: { type: 'number', nullable: true, example: 34.9671 },
                           longitude: { type: 'number', nullable: true, example: 135.7727 },
                           geoSource: { type: 'string', nullable: true, enum: ['url', 'geocode', 'not_found'], example: 'url' }
                         }
                       }
                     },
                     connections: {
                       type: 'array',
                       items: {
                         type: 'object',
                         properties: {
                           id: { type: 'integer', example: 1 },
                           fromAttractionId: { type: 'integer', example: 1 },
                           toAttractionId: { type: 'integer', example: 2 },
                           transportMode: { type: 'string', nullable: true, example: 'transit' },
                           duration: { type: 'string', nullable: true, example: '約 40 分鐘' },
                           route: { type: 'string', nullable: true, example: 'JR 稻荷站 → 京都站' },
                           notes: { type: 'string', nullable: true, example: null }
                         }
                       }
                     }
                   }
                 }
               },
               unscheduledAttractions: {
                 type: 'array',
                 description: 'Attractions not scheduled on any day, ordered by sortOrder',
                 items: {
                   type: 'object',
                   properties: {
                     id: { type: 'integer', example: 7 },
                     name: { type: 'string', example: '嵐山竹林' },
                     categoryId: { type: 'integer', nullable: true, example: 1 },
                     googleMapUrl: { type: 'string', nullable: true, example: null },
                     notes: { type: 'string', nullable: true, example: null },
                     sortOrder: { type: 'integer', example: 0 }
                   }
                 }
               }
             }
           }
         }
       }
     }
     #swagger.responses[400] = { description: 'Invalid tripId' } */
  const tripId = idParam(req, 'tripId');
  const content = await tripRepo.findContent(tripId);
  if (!content) {
    logger.warn('Get-trip-content rejected: trip not found', { tripId });
    res.status(404).json({ error: 'Trip not found' });
    return;
  }
  res.json(content);
}
