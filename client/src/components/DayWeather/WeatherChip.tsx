import { CloudOff, MapPin, Umbrella } from 'lucide-react';
import {
  type MouseEvent,
  type PointerEvent,
  useCallback,
  useRef,
  useState,
} from 'react';

import AnchoredPopover from '@/components/ui/AnchoredPopover';
import { CHIP_CLS } from '@/components/ui/chipStyles';
import { useDailyWeather } from '@/hooks/useDailyWeather';

import WeatherDetails from './WeatherDetails';
import WeatherIcon from './WeatherIcon';

interface Props {
  locationName: string;
  /** Day date (YYYY-MM-DD) to show the forecast of. */
  date: string;
}

/** Thin rule between the groups of information inside a tag. */
function ChipDivider({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`h-3 w-px bg-muted-foreground/30 ${className}`}
    />
  );
}

/**
 * Location tag carrying that place's forecast (condition icon, temperature
 * range and chance of rain; only the icon on mobile). The full forecast opens
 * as a tooltip while the mouse is over the tag, or on tap or keyboard
 * activation.
 */
export default function WeatherChip({ locationName, date }: Props) {
  const weather = useDailyWeather(locationName, date);
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const pointerTypeRef = useRef('');
  const close = useCallback(() => setOpen(false), []);

  const handlePointerEnter = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') {
      setOpen(true);
    }
  };
  const handlePointerLeave = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') {
      close();
    }
  };
  const handleClick = (e: MouseEvent) => {
    // A mouse already opened it by hovering, so its click must not close it.
    // Keyboard clicks have no detail and toggle, as taps do.
    const byMouse = e.detail > 0 && pointerTypeRef.current === 'mouse';
    setOpen(prev => byMouse || !prev);
  };

  return (
    <>
      <button
        ref={anchorRef}
        type='button'
        aria-expanded={open}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={e => {
          pointerTypeRef.current = e.pointerType;
        }}
        onClick={handleClick}
        onBlur={close}
        className={`${CHIP_CLS} gap-2! px-2.5! py-1! transition-colors hover:text-foreground pointer-coarse:min-h-10`}
      >
        <span className='flex items-center gap-1'>
          <MapPin size={10} className='shrink-0' />
          <span className='max-w-25 truncate font-medium text-foreground'>
            {locationName}
          </span>
        </span>
        <ChipDivider />
        {weather.status === 'loading' && (
          <span className='animate-pulse'>…</span>
        )}
        {weather.status === 'success' && (
          <>
            <span className='flex items-center gap-1'>
              <WeatherIcon code={weather.data.icon} size={14} />
              <span className='max-sm:hidden'>
                {weather.data.tempMin}°/{weather.data.tempMax}°
              </span>
            </span>
            <ChipDivider className='max-sm:hidden' />
            <span className='flex items-center gap-0.5 max-sm:hidden'>
              <Umbrella size={10} />
              {weather.data.pop}%
            </span>
          </>
        )}
        {weather.status !== 'loading' && weather.status !== 'success' && (
          <>
            <CloudOff size={12} className='opacity-50' />
            <span className='sr-only'>無天氣資料</span>
          </>
        )}
      </button>

      {open && (
        <AnchoredPopover
          anchorRef={anchorRef}
          label={`${locationName} 天氣詳情`}
          onClose={close}
        >
          <WeatherDetails locationName={locationName} weather={weather} />
        </AnchoredPopover>
      )}
    </>
  );
}
