import { Pencil } from 'lucide-react';

import IconButton from '@/components/ui/IconButton';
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
      <IconButton label='編輯當日設定' size='sm' onClick={onEdit}>
        <Pencil size={14} />
      </IconButton>

      {onOpenMap && (
        <DayMapButton availability={mapAvailability} onClick={onOpenMap} />
      )}
    </div>
  );
}
