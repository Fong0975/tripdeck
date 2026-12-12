import { Droplets, Umbrella } from 'lucide-react';

import type { WeatherSource, WeatherState } from '@/utils/weatherApi';

import WeatherIcon from './WeatherIcon';

interface Props {
  locationName: string;
  weather: WeatherState;
}

const SOURCE_LABELS: Record<WeatherSource, string> = {
  openweathermap: 'OpenWeatherMap',
  visualcrossing: 'Visual Crossing',
};

/** Message shown for a lookup that has no forecast to display. */
function statusMessage(
  status: Exclude<WeatherState['status'], 'success'>,
  locationName: string,
): string {
  switch (status) {
    case 'loading':
      return '查詢中…';
    case 'not_found':
      return `找不到「${locationName}」的天氣資料`;
    case 'out_of_range':
      return '超出預報範圍（僅支援今日起 5 天內）';
    case 'error':
      return '天氣資料取得失敗';
  }
}

/** Full forecast of one place, or why there is none. */
export default function WeatherDetails({ locationName, weather }: Props) {
  if (weather.status !== 'success') {
    return (
      <p className='text-center text-xs text-muted-foreground'>
        {statusMessage(weather.status, locationName)}
      </p>
    );
  }

  const { data, source } = weather;
  return (
    <div className='flex flex-col items-center gap-1 text-xs'>
      <p className='font-medium text-foreground'>{locationName}</p>
      <WeatherIcon code={data.icon} />
      <p className='text-foreground capitalize'>{data.description}</p>
      <p className='text-foreground/80'>
        {data.tempMin}° / {data.tempMax}°C
      </p>
      <p className='flex items-center gap-1 text-muted-foreground'>
        <Droplets size={10} />
        濕度 {data.humidity}%
      </p>
      <p className='flex items-center gap-1 text-muted-foreground'>
        <Umbrella size={10} />
        降雨機率 {data.pop}%
      </p>
      <p className='text-muted-foreground'>資料來源：{SOURCE_LABELS[source]}</p>
    </div>
  );
}
