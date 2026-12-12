import { MapPin } from 'lucide-react';

import { CHIP_CLS } from '@/components/ui/chipStyles';
import type { DayLocation } from '@/types';

import WeatherChip from '../DayWeather/WeatherChip';

interface Props {
  locations: DayLocation[];
  /** Day date (YYYY-MM-DD) the forecasts are for. */
  date: string;
  /** Adds each place's forecast to its tag. */
  showWeather: boolean;
}

/**
 * Location tags shown under a day's header. They are edited in the day's
 * settings dialog.
 */
export default function LocationChips({ locations, date, showWeather }: Props) {
  return (
    <ul aria-label='當日地區' className='flex flex-wrap items-center gap-2'>
      {locations.map(location => (
        <li key={location.id}>
          {showWeather ? (
            <WeatherChip locationName={location.name} date={date} />
          ) : (
            <span className={CHIP_CLS}>
              <MapPin size={10} className='shrink-0' />
              <span className='max-w-25 truncate'>{location.name}</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
