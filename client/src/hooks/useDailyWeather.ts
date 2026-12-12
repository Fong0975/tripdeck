import { useEffect, useState } from 'react';

import { fetchDailyWeather, type WeatherState } from '@/utils/weatherApi';

/**
 * Looks up one place's forecast for one date.
 *
 * A result is kept together with the lookup it answers, so a changed place or
 * date reads as loading at once and a slower, outdated response is never shown.
 *
 * @param locationName - Place to look up.
 * @param date - Day date (YYYY-MM-DD).
 * @returns The lookup's current state.
 */
export function useDailyWeather(
  locationName: string,
  date: string,
): WeatherState {
  const key = `${locationName}::${date}`;
  const [settled, setSettled] = useState<{
    key: string;
    state: WeatherState;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const settle = (state: WeatherState) => {
      if (active) {
        setSettled({ key, state });
      }
    };
    fetchDailyWeather(locationName, date)
      .then(settle)
      .catch(() => settle({ status: 'error' }));
    return () => {
      active = false;
    };
  }, [key, locationName, date]);

  return settled?.key === key ? settled.state : { status: 'loading' };
}
