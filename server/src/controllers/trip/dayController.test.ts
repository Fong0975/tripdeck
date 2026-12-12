import { describe, expect, it, vi } from 'vitest';

vi.mock('../../repositories/trip', () => ({
  findDayByIdAndTripId: vi.fn(),
  updateDay: vi.fn(),
}));

import * as tripRepo from '../../repositories/trip';
import { createMockReqRes, expectJsonStatus } from '../../test-utils/httpMocks';

import { updateDay } from './dayController';

const sampleDay = { id: 10, day: 1, date: '2024-05-10' };
const params = { tripId: '1', dayId: '10' };

describe('updateDay', () => {
  it.each([
    {
      name: 'trims the notes and location names',
      body: { notes: '  New notes  ', locations: ['  Taipei  ', 'Jiufen'] },
      stored: { notes: 'New notes', locations: ['Taipei', 'Jiufen'] },
    },
    {
      name: 'stores null for blank notes',
      body: { notes: '   ', locations: [] },
      stored: { notes: null, locations: [] },
    },
    {
      name: 'stores null when notes is missing',
      body: { locations: [] },
      stored: { notes: null, locations: [] },
    },
  ])('$name and responds with 204', async ({ body, stored }) => {
    vi.mocked(tripRepo.findDayByIdAndTripId).mockResolvedValue(sampleDay);
    const { req, res } = createMockReqRes({ params, body });

    await updateDay(req, res);

    expect(tripRepo.updateDay).toHaveBeenCalledWith(10, stored);
    expect(res.status).toHaveBeenCalledWith(204);
  });

  it.each([
    {
      name: 'notes is not a string',
      body: { notes: 42, locations: [] },
      error: 'notes must be a string',
    },
    {
      name: 'locations is missing',
      body: { notes: null },
      error: 'locations must be an array',
    },
    {
      name: 'a location is blank',
      body: { locations: ['  '] },
      error: 'location name is required',
    },
    {
      name: 'a location is not a string',
      body: { locations: [1] },
      error: 'location name is required',
    },
  ])('returns 400 when $name', async ({ body, error }) => {
    const { req, res } = createMockReqRes({ params, body });

    await updateDay(req, res);

    expectJsonStatus(res, 400, { error });
    expect(tripRepo.updateDay).not.toHaveBeenCalled();
  });

  it('returns 400 when a location name is too long', async () => {
    const { req, res } = createMockReqRes({
      params,
      body: { locations: ['a'.repeat(256)] },
    });

    await updateDay(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(tripRepo.updateDay).not.toHaveBeenCalled();
  });

  it('returns 404 when the day is not found', async () => {
    vi.mocked(tripRepo.findDayByIdAndTripId).mockResolvedValue(null);
    const { req, res } = createMockReqRes({ params, body: { locations: [] } });

    await updateDay(req, res);

    expectJsonStatus(res, 404, { error: 'Day not found' });
    expect(tripRepo.updateDay).not.toHaveBeenCalled();
  });
});
