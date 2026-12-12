import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { DayLocation } from '@/types';

import LocationChips from './LocationChips';

vi.mock('../DayWeather/WeatherChip', () => ({
  default: ({ locationName, date }: { locationName: string; date: string }) => (
    <span>
      weather-{locationName}-{date}
    </span>
  ),
}));

const locations: DayLocation[] = [
  { id: 1, name: 'Tokyo' },
  { id: 2, name: 'Osaka' },
];

describe('LocationChips', () => {
  it.each([
    { showWeather: false, texts: ['Tokyo', 'Osaka'] },
    {
      showWeather: true,
      texts: ['weather-Tokyo-2026-08-20', 'weather-Osaka-2026-08-20'],
    },
  ])(
    'renders every location with showWeather $showWeather',
    ({ showWeather, texts }) => {
      render(
        <LocationChips
          locations={locations}
          date='2026-08-20'
          showWeather={showWeather}
        />,
      );

      expect(screen.getAllByRole('listitem')).toHaveLength(2);
      texts.forEach(text => expect(screen.getByText(text)).toBeInTheDocument());
    },
  );
});
