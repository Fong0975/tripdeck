import { Clock, Map as MapIcon } from 'lucide-react';

import IconButton from '@/components/ui/IconButton';
import type { MapsAvailability } from '@/utils/mapsApi';
import { exhaustedMapTooltip } from '@/utils/mapsApi/exhaustedMapTooltip';

import { SIDE_VIEWS } from './sideViews';
import type { SideView } from './usePlannerDrawers';

const ICONS: Record<SideView, typeof Clock> = { timeline: Clock, map: MapIcon };

interface Props {
  /** Hides the map button while unavailable and disables it once exhausted. */
  mapAvailability: MapsAvailability;
  onOpen: (view: SideView) => void;
}

/**
 * The small-screen buttons opening the timeline and the map full screen.
 * An exhausted map button is `aria-disabled` rather than `disabled`, so its
 * tooltip still shows and it stays focusable.
 */
export default function DayViewButtons({ mapAvailability, onOpen }: Props) {
  const renderButton = (view: SideView) => {
    const Icon = ICONS[view];
    const exhausted =
      view === 'map' && mapAvailability.state === 'exhausted'
        ? exhaustedMapTooltip(mapAvailability.resetAt)
        : undefined;

    return (
      <IconButton
        label={`檢視${SIDE_VIEWS[view].label}`}
        title={exhausted}
        aria-haspopup='dialog'
        aria-disabled={exhausted !== undefined}
        className='aria-disabled:cursor-not-allowed aria-disabled:opacity-50'
        onClick={exhausted ? undefined : () => onOpen(view)}
      >
        <Icon size={18} aria-hidden />
      </IconButton>
    );
  };

  return (
    <>
      {renderButton('timeline')}
      {mapAvailability.state !== 'unavailable' && renderButton('map')}
    </>
  );
}
