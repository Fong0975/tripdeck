import { Clock, Map as MapIcon } from 'lucide-react';

import IconButton from '@/components/ui/IconButton';
import type { MapsAvailability } from '@/utils/mapsApi';
import { exhaustedMapTooltip } from '@/utils/mapsApi/exhaustedMapTooltip';

import BarButton from './BarButton';
import { SIDE_VIEWS } from './sideViews';
import type { SideView } from './usePlannerDrawers';

const ICONS: Record<SideView, typeof Clock> = { timeline: Clock, map: MapIcon };

interface Props {
  /** Icon buttons beside the day title, or labelled ones in the side rail. */
  placement: 'title' | 'rail';
  /** Hides the map button while unavailable and disables it once exhausted. */
  mapAvailability: MapsAvailability;
  onOpen: (view: SideView) => void;
}

/**
 * The small-screen buttons opening the timeline and the map full screen:
 * beside the day title when upright, in the side rail when held sideways.
 * An exhausted map button is `aria-disabled` rather than `disabled`, so its
 * tooltip still shows and it stays focusable.
 */
export default function DayViewButtons({
  placement,
  mapAvailability,
  onOpen,
}: Props) {
  const renderButton = (view: SideView) => {
    const Icon = ICONS[view];
    const exhausted =
      view === 'map' && mapAvailability.state === 'exhausted'
        ? exhaustedMapTooltip(mapAvailability.resetAt)
        : undefined;

    const { label } = SIDE_VIEWS[view];
    const name = `檢視${label}`;
    const buttonProps = {
      title: exhausted ?? name,
      'aria-haspopup': 'dialog' as const,
      'aria-disabled': exhausted !== undefined,
      onClick: exhausted ? undefined : () => onOpen(view),
    };

    return placement === 'rail' ? (
      <BarButton icon={Icon} aria-label={name} {...buttonProps}>
        {label}
      </BarButton>
    ) : (
      <IconButton
        label={name}
        className='aria-disabled:cursor-not-allowed aria-disabled:opacity-50'
        {...buttonProps}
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
