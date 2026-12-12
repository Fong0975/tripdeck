import { useMemo, useState } from 'react';

import { useAttractionCategoryList } from '@/components/AttractionCategories/AttractionCategoriesContext';
import { withCategoryEmoji } from '@/components/AttractionCategories/categoryDisplay';
import { useTripGeo } from '@/hooks/useTripGeo';
import type { Attraction, DayPlan } from '@/types';
import {
  buildMapPoints,
  hasCoordinates,
  toUnscheduledDay,
} from '@/utils/googleMaps/mapPoints';

import DayMapCanvas from './DayMapCanvas';
import { dayTabId } from './dayTabId';
import DayTabs from './DayTabs';
import MapNotice from './MapNotice';

export interface DayMapPanelProps {
  tripId: number;
  days: DayPlan[];
  /** Drawn like other days' attractions; shown only with "other days" on. */
  unscheduledAttractions: Attraction[];
  /** Index into `days` of the day the map is showing. */
  activeIndex: number;
  onSelectDay: (dayIndex: number) => void;
}

const PANEL_ID = 'day-map-panel';

/**
 * One tab per trip day (unscheduled attractions have no tab and only appear
 * among the other days' markers) above the map of the selected day. Fills the
 * flex column it is placed in; renders nothing when the selected day does not
 * exist.
 */
export default function DayMapPanel({
  tripId,
  days,
  unscheduledAttractions,
  activeIndex,
  onSelectDay,
}: DayMapPanelProps) {
  const mapDays = useMemo(
    () =>
      unscheduledAttractions.length > 0
        ? [...days, toUnscheduledDay(unscheduledAttractions)]
        : days,
    [days, unscheduledAttractions],
  );
  const geo = useTripGeo(tripId, mapDays, days[activeIndex]?.id);
  const [showOtherDays, setShowOtherDays] = useState(true);
  const { categories } = useAttractionCategoryList();
  const allPoints = useMemo(
    () =>
      buildMapPoints(geo.days, attraction =>
        withCategoryEmoji(categories, attraction),
      ),
    [geo.days, categories],
  );
  const activeDayId = days[activeIndex]?.id;
  const points = useMemo(
    () =>
      showOtherDays
        ? allPoints
        : allPoints.filter(point => point.dayId === activeDayId),
    [allPoints, showOtherDays, activeDayId],
  );

  const activeDay = days[activeIndex];
  if (!activeDay) {
    return null;
  }
  const unlocatedCount = geo.days[activeIndex].attractions.filter(
    attraction => !hasCoordinates(attraction),
  ).length;

  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      <DayTabs
        days={days}
        activeIndex={activeIndex}
        onSelect={onSelectDay}
        panelId={PANEL_ID}
      />

      <div
        id={PANEL_ID}
        role='tabpanel'
        aria-labelledby={dayTabId(activeDay)}
        className='relative min-h-0 flex-1 bg-muted/30'
      >
        <DayMapCanvas points={points} activeDayId={activeDay.id} />
        <MapNotice
          resolving={geo.resolving}
          failed={geo.failed}
          geocodeExhausted={geo.geocodeExhausted}
          unlocatedCount={unlocatedCount}
          showOtherDays={showOtherDays}
          onToggleOtherDays={() => setShowOtherDays(show => !show)}
        />
      </div>
    </div>
  );
}
