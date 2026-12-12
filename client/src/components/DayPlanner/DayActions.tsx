import { Pencil } from 'lucide-react';

import type { MapsAvailability } from '@/utils/mapsApi';

import DayMapButton from './DayMapButton';

interface Props {
  onEdit: () => void;
  /** Opens the day's map; the map button is omitted when not provided. */
  onOpenMap?: () => void;
  mapAvailability?: MapsAvailability;
}

const MAP_UNAVAILABLE: MapsAvailability = { state: 'unavailable' };

/**
 * The day-settings icon button, plus a map button when the map feature is
 * available, shown at the start of the row under a day's title.
 */
export default function DayActions({
  onEdit,
  onOpenMap,
  mapAvailability = MAP_UNAVAILABLE,
}: Props) {
  return (
    <div className='flex items-center gap-1'>
      <button
        type='button'
        onClick={onEdit}
        aria-label='編輯當日設定'
        title='編輯當日設定'
        className='flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground'
      >
        <Pencil size={14} />
      </button>

      {onOpenMap && (
        <DayMapButton availability={mapAvailability} onClick={onOpenMap} />
      )}
    </div>
  );
}
