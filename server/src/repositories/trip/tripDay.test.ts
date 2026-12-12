import { describe, expect, it, vi } from 'vitest';

import { db } from '../../test-utils/dbMocks';

import { findDayByIdAndTripId, updateDay } from './tripDay';

vi.mock('../../config/database', async () => {
  const { db } = await import('../../test-utils/dbMocks');
  return db.module;
});

const mockPoolExecute = db.pool.execute;
const mockConnExecute = db.conn.execute;

describe('findDayByIdAndTripId', () => {
  it('returns the day with its date formatted via toDateString', async () => {
    const row = { id: 10, trip_id: 5, day: 2, date: new Date(2026, 4, 1) };
    mockPoolExecute.mockResolvedValueOnce([[row]]);

    const result = await findDayByIdAndTripId(5, 10);

    expect(result).toEqual({ id: 10, day: 2, date: '2026-05-01' });
  });

  it('returns null when the day does not belong to the trip', async () => {
    mockPoolExecute.mockResolvedValueOnce([[]]);

    const result = await findDayByIdAndTripId(5, 999);

    expect(result).toBeNull();
    expect(mockPoolExecute).toHaveBeenCalledWith(
      'SELECT * FROM trip_days WHERE id = ? AND trip_id = ?',
      [999, 5],
    );
  });
});

describe('updateDay', () => {
  it('replaces the notes and locations in order inside one transaction', async () => {
    await updateDay(10, { notes: 'new notes', locations: ['A', 'B'] });

    expect(mockConnExecute.mock.calls).toEqual([
      ['UPDATE trip_days SET notes = ? WHERE id = ?', ['new notes', 10]],
      ['DELETE FROM trip_day_locations WHERE trip_day_id = ?', [10]],
      [expect.stringContaining('INSERT INTO'), [10, 'A', 0]],
      [expect.stringContaining('INSERT INTO'), [10, 'B', 1]],
    ]);
    expect(db.conn.commit).toHaveBeenCalled();
    expect(mockPoolExecute).not.toHaveBeenCalled();
  });

  it('rolls back and rethrows when a statement fails', async () => {
    mockConnExecute.mockRejectedValueOnce(new Error('update failed'));

    await expect(updateDay(10, { notes: null, locations: [] })).rejects.toThrow(
      'update failed',
    );

    expect(db.conn.rollback).toHaveBeenCalled();
    expect(db.conn.commit).not.toHaveBeenCalled();
  });
});
