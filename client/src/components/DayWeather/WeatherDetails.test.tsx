import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { makeWeatherSuccess } from '@/test-utils/fixtures';
import type { WeatherState } from '@/utils/weatherApi';

import WeatherDetails from './WeatherDetails';

describe('WeatherDetails', () => {
  it.each<{ weather: WeatherState; text: string }>([
    { weather: { status: 'loading' }, text: '查詢中…' },
    { weather: { status: 'not_found' }, text: '找不到「Tokyo」的天氣資料' },
    {
      weather: { status: 'out_of_range' },
      text: '超出預報範圍（僅支援今日起 5 天內）',
    },
    { weather: { status: 'error' }, text: '天氣資料取得失敗' },
  ])('explains the $weather.status state', ({ weather, text }) => {
    render(<WeatherDetails locationName='Tokyo' weather={weather} />);

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it.each([
    { source: 'openweathermap' as const, label: 'OpenWeatherMap' },
    { source: 'visualcrossing' as const, label: 'Visual Crossing' },
  ])('shows the full forecast from $label', ({ source, label }) => {
    const weather = makeWeatherSuccess(
      {
        description: 'Clear sky',
        tempMin: 20,
        tempMax: 28,
        humidity: 55,
        pop: 30,
      },
      source,
    );

    render(<WeatherDetails locationName='Tokyo' weather={weather} />);

    expect(screen.getByText('Tokyo')).toBeInTheDocument();
    expect(screen.getByText('Clear sky')).toBeInTheDocument();
    expect(screen.getByText('20° / 28°C')).toBeInTheDocument();
    expect(screen.getByText('濕度 55%')).toBeInTheDocument();
    expect(screen.getByText('降雨機率 30%')).toBeInTheDocument();
    expect(screen.getByText(`資料來源：${label}`)).toBeInTheDocument();
  });
});
