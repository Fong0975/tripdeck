import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeWeatherSuccess } from '@/test-utils/fixtures';
import { fetchDailyWeather, type WeatherResult } from '@/utils/weatherApi';

import { useDailyWeather } from './useDailyWeather';

vi.mock('@/utils/weatherApi', () => ({ fetchDailyWeather: vi.fn() }));

const mockedFetch = vi.mocked(fetchDailyWeather);

const DATE = '2026-08-20';

beforeEach(() => {
  mockedFetch.mockReset();
});

describe('useDailyWeather', () => {
  it.each([
    {
      name: 'a resolved lookup',
      arrange: () => mockedFetch.mockResolvedValue({ status: 'not_found' }),
      status: 'not_found',
    },
    {
      name: 'a rejected lookup',
      arrange: () => mockedFetch.mockRejectedValue(new Error('network')),
      status: 'error',
    },
  ])('starts loading then reports $name', async ({ arrange, status }) => {
    arrange();

    const { result } = renderHook(() => useDailyWeather('Tokyo', DATE));

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe(status));
    expect(mockedFetch).toHaveBeenCalledWith('Tokyo', DATE);
  });

  it.each([
    { name: 'place', next: { place: 'Osaka', date: DATE } },
    { name: 'date', next: { place: 'Tokyo', date: '2026-08-21' } },
  ])('ignores a stale response after the $name changes', async ({ next }) => {
    let resolveStale!: (r: WeatherResult) => void;
    const fresh = makeWeatherSuccess({ description: 'Fresh' });
    mockedFetch
      .mockReturnValueOnce(
        new Promise<WeatherResult>(resolve => {
          resolveStale = resolve;
        }),
      )
      .mockResolvedValueOnce(fresh);
    const { result, rerender } = renderHook(
      ({ place, date }) => useDailyWeather(place, date),
      { initialProps: { place: 'Tokyo', date: DATE } },
    );

    rerender(next);
    await waitFor(() => expect(result.current).toEqual(fresh));
    await act(async () => {
      resolveStale(makeWeatherSuccess({ description: 'Stale' }));
    });

    expect(result.current).toEqual(fresh);
  });
});
