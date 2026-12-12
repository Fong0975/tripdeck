import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeWeatherSuccess } from '@/test-utils/fixtures';
import { setupUser } from '@/test-utils/render';
import { fetchDailyWeather, type WeatherResult } from '@/utils/weatherApi';

import WeatherChip from './WeatherChip';

vi.mock('@/utils/weatherApi', () => ({ fetchDailyWeather: vi.fn() }));

const mockedFetch = vi.mocked(fetchDailyWeather);

const DATE = '2026-08-20';

function setupChip(result: WeatherResult) {
  mockedFetch.mockResolvedValue(result);
  render(<WeatherChip locationName='Tokyo' date={DATE} />);
  return screen.getByRole('button', { name: /Tokyo/ });
}

const queryTooltip = () =>
  screen.queryByRole('group', { name: 'Tokyo 天氣詳情' });

beforeEach(() => {
  mockedFetch.mockReset();
});

describe('WeatherChip', () => {
  it('shows the temperature range and chance of rain', async () => {
    setupChip(makeWeatherSuccess({ tempMin: 20, tempMax: 28, pop: 0 }));

    const temperatures = await screen.findByText('20°/28°');
    const rain = screen.getByText('0%');

    // Both are left to the tooltip on mobile.
    expect(temperatures).toHaveClass('max-sm:hidden');
    expect(rain).toHaveClass('max-sm:hidden');
  });

  it.each(['not_found', 'out_of_range', 'error'] as const)(
    'marks a %s lookup as having no weather data',
    async status => {
      setupChip({ status });

      expect(await screen.findByText('無天氣資料')).toBeInTheDocument();
    },
  );

  it('shows the tooltip while hovered, and keeps it on a mouse click', async () => {
    const user = setupUser();
    const chip = setupChip(makeWeatherSuccess({ description: 'Clear sky' }));
    expect(queryTooltip()).not.toBeInTheDocument();

    await user.hover(chip);
    expect(queryTooltip()).toHaveTextContent('Clear sky');
    await user.click(chip);
    expect(queryTooltip()).toBeInTheDocument();

    await user.unhover(chip);
    expect(queryTooltip()).not.toBeInTheDocument();
  });

  it('toggles the tooltip on tap', async () => {
    const user = setupUser();
    const chip = setupChip(makeWeatherSuccess());
    const tap = () => user.pointer({ keys: '[TouchA]', target: chip });

    await tap();
    expect(queryTooltip()).toBeInTheDocument();

    await tap();
    expect(queryTooltip()).not.toBeInTheDocument();
  });

  it('toggles the tooltip from the keyboard and closes it on blur', async () => {
    const user = setupUser();
    setupChip(makeWeatherSuccess());

    await user.tab();
    await user.keyboard('{Enter}');
    expect(queryTooltip()).toBeInTheDocument();

    await user.tab();
    expect(queryTooltip()).not.toBeInTheDocument();
  });
});
