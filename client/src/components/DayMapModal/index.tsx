import { X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';

import { useAttractionCategoryList } from '@/components/AttractionCategories/AttractionCategoriesContext';
import { withCategoryEmoji } from '@/components/AttractionCategories/categoryDisplay';
import IconButton from '@/components/ui/IconButton';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { useEscapeToClose } from '@/hooks/useEscapeToClose';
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

interface Props {
  tripId: number;
  days: DayPlan[];
  /** Drawn like other days' attractions; shown only with "other days" on. */
  unscheduledAttractions: Attraction[];
  initialDayIndex: number;
  onClose: () => void;
}

const PANEL_ID = 'day-map-panel';

/**
 * Near-full-screen modal with one tab per trip day (unscheduled attractions
 * have no tab and only appear among the other days' markers). Opens on the day whose
 * map button was clicked; the area below the tabs is the map for the selected
 * day. Closes on Escape, backdrop click and the close button.
 */
export default function DayMapModal({
  tripId,
  days,
  unscheduledAttractions,
  initialDayIndex,
  onClose,
}: Props) {
  const [activeIndex, setActiveIndex] = useState(initialDayIndex);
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

  useEscapeToClose(onClose);
  const panelRef = useDialogFocus<HTMLDivElement>();

  const activeDay = days[activeIndex];
  if (!activeDay) {
    return null;
  }
  const unlocatedCount = geo.days[activeIndex].attractions.filter(
    attraction => !hasCoordinates(attraction),
  ).length;

  return createPortal(
    <div className='fixed inset-0 z-50 p-3 sm:p-6'>
      <div
        data-testid='day-map-backdrop'
        className='absolute inset-0 bg-black/50 backdrop-blur-xs'
        onClick={onClose}
      />

      <div
        ref={panelRef}
        role='dialog'
        aria-modal='true'
        aria-label='行程地圖'
        tabIndex={-1}
        className='relative flex size-full animate-slide-up flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl focus:outline-hidden'
      >
        <div className='flex items-center justify-between px-5 pt-4'>
          <h2 className='text-xl font-bold text-foreground'>行程地圖</h2>
          <IconButton label='關閉地圖' onClick={onClose}>
            <X size={20} />
          </IconButton>
        </div>

        <DayTabs
          days={days}
          activeIndex={activeIndex}
          onSelect={setActiveIndex}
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
    </div>,
    document.body,
  );
}
