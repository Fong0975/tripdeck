import DayMapPanel, {
  type DayMapPanelProps,
} from '@/components/DayMap/DayMapPanel';
import DayMapSection from '@/components/DayMap/DayMapSection';
import TripTimeline from '@/components/TripTimeline';

import type { SideView } from './usePlannerDrawers';

interface Props extends DayMapPanelProps {
  view: SideView;
  /** Set to false where the container already names the view. */
  showHeading: boolean;
}

/** The content of a trip view: the timeline of every day, or the trip map. */
export default function SideViewContent({
  view,
  showHeading,
  ...mapProps
}: Props) {
  if (view === 'timeline') {
    return <TripTimeline days={mapProps.days} showHeading={showHeading} />;
  }
  const TripMap = showHeading ? DayMapSection : DayMapPanel;
  return <TripMap {...mapProps} />;
}
