import type { MapsAvailability } from '@/utils/mapsApi';
import { exhaustedMapTooltip } from '@/utils/mapsApi/exhaustedMapTooltip';

import DrawerTab from './DrawerTab';
import { SIDE_VIEWS } from './sideViews';
import type { SideView } from './usePlannerDrawers';

interface Props {
  /** The view currently shown in the unscheduled column, if any. */
  sideView: SideView | null;
  /** Hides the map tab while unavailable and disables it once exhausted. */
  mapAvailability: MapsAvailability;
  onToggle: (view: SideView) => void;
}

/**
 * The timeline and map tabs of the large-screen tab strip. Clicking one swaps
 * its view into the unscheduled column; clicking the shown one again expands
 * it, which its chevrons announce.
 */
export default function SideViewTabs({
  sideView,
  mapAvailability,
  onToggle,
}: Props) {
  const renderTab = (view: SideView) => {
    const { label, panelId } = SIDE_VIEWS[view];
    const shown = sideView === view;
    const exhausted =
      view === 'map' && !shown && mapAvailability.state === 'exhausted';

    return (
      <DrawerTab
        label={label}
        controlsId={panelId}
        expanded={false}
        ariaLabel={shown ? `全螢幕展開${label}` : undefined}
        selected={shown}
        showChevrons={shown}
        disabledReason={
          exhausted ? exhaustedMapTooltip(mapAvailability.resetAt) : undefined
        }
        onToggle={() => onToggle(view)}
        className='h-auto'
      />
    );
  };

  return (
    <>
      {renderTab('timeline')}
      {mapAvailability.state !== 'unavailable' && renderTab('map')}
    </>
  );
}
