import {
  DndContext,
  DragOverlay,
  MeasuringStrategy,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useCallback, useMemo } from 'react';

import AttractionCard from '@/components/AttractionCard';
import DayMapSection from '@/components/DayMap/DayMapSection';
import DayPlanner from '@/components/DayPlanner';
import TripTimeline from '@/components/TripTimeline';
import UnscheduledPanel from '@/components/UnscheduledPanel';
import UnscheduledTab from '@/components/UnscheduledPanel/UnscheduledTab';
import { useMapsStatus } from '@/hooks/useMapsStatus';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { Attraction, TripContent } from '@/types';
import { dayTabIndex, UNSCHEDULED_TAB_DROPPABLE_ID } from '@/utils/dndIds';

import { tabFirstCollisionDetection } from './collisionDetection';
import DesktopSidePanel from './DesktopSidePanel';
import DrawerTab from './DrawerTab';
import PlannerBottomBar from './PlannerBottomBar';
import PlannerDrawer from './PlannerDrawer';
import { SIDE_VIEWS } from './sideViews';
import SideViewTabs from './SideViewTabs';
import type { BoardCallbacks } from './useBoardHandlers';
import { useDragHoverOpen } from './useDragHoverOpen';
import { useDropHighlight } from './useDropHighlight';
import { usePlannerDrawers } from './usePlannerDrawers';

const noop = () => {};

/**
 * Cards change height when the day's cards shrink right after a drag starts,
 * so droppables are re-measured throughout the drag instead of only once.
 */
const DROPPABLE_MEASURING = {
  droppable: { strategy: MeasuringStrategy.Always },
};

const DESKTOP_QUERY = '(min-width: 1024px)';
const UNSCHEDULED_PANEL_ID = 'unscheduled-panel';

/**
 * Large screens place the unscheduled list, a narrow strip holding the
 * drawer tabs, and the day itinerary side by side; the unscheduled column is
 * about a third of the width, kept between 20rem and 30rem.
 */
const GRID_CLASSES =
  'h-full lg:grid lg:min-h-0 lg:grid-cols-[clamp(20rem,32%,30rem)_3.5rem_minmax(0,1fr)] lg:grid-rows-1';

/**
 * The day itinerary scrolls on its own rather than through a wrapper of the
 * whole planner. dnd-kit shifts a droppable's measured position by the scroll
 * of every DOM ancestor, so the bar and drawers, which stay put on screen,
 * must not sit inside a scrolling element or they become hard to hit.
 */
const DAY_SECTION_CLASSES =
  'flex h-full min-w-0 flex-col overflow-y-auto overscroll-contain px-(--planner-pr) pb-6 [overflow-anchor:none] lg:col-start-3 lg:row-start-1 lg:min-h-0 lg:pr-(--planner-pr) lg:pb-0 lg:pl-4';

/** Grid cells of the three large-screen columns. */
const TAB_STRIP_CELL = 'lg:col-start-2 lg:row-start-1';

interface Props extends BoardCallbacks {
  tripId: number;
  content: TripContent;
  selectedDayIndex: number;
  onSelectDay: (dayIndex: number) => void;
  sensors: Parameters<typeof DndContext>[0]['sensors'];
  onDragStart: (event: DragStartEvent) => void;
  onDragOver: (event: DragOverEvent) => void;
  onDragCancel: () => void;
  onDragEnd: (event: DragEndEvent) => void;
  activeAttractionId: number | null;
  getActiveAttraction: () => Attraction | undefined;
}

/**
 * The planner screen: the unscheduled attractions, the selected day's
 * itinerary, the trip timeline and the trip map inside one drag context, so
 * cards can move between the lists.
 *
 * On large screens the unscheduled list is a bordered column flush with the
 * left edge, with its tab ("景點") and the timeline's and map's tabs one under
 * the other on its right edge; the itinerary fills the rest. Clicking the
 * timeline or map tab swaps that view into the unscheduled column (same
 * width); clicking it again expands it into a drawer over the whole planner
 * body (it never covers what is above it) with its tab on the right edge, and
 * once more shrinks it back. The unscheduled tab brings the list back. The
 * map and the itinerary always show the same day.
 *
 * While dragging, resting on a day tab switches to that day, and on small
 * screens resting on the unscheduled button opens (or closes) its drawer, so a
 * card's position there can be chosen in the same drag.
 *
 * On small screens only the day itinerary is shown and both panels are
 * drawers hidden past the left edge, opened from a bar at the bottom;
 * opening one closes the other. The unscheduled button is also a drop target
 * for sending a card back. Starting to drag a card closes the panels so the
 * target day is reachable. While collapsed the unscheduled drawer no longer
 * accepts drops: its droppables were measured while it was open and would
 * otherwise swallow drops meant for the day.
 */
export default function PlannerLayout({
  tripId,
  content,
  selectedDayIndex,
  onSelectDay,
  sensors,
  onDragStart,
  onDragOver,
  onDragEnd,
  onDragCancel,
  activeAttractionId,
  getActiveAttraction,
  onAddAttraction,
  onEditAttraction,
  onDeleteAttraction,
  onDuplicateAttraction,
  ...dayCallbacks
}: Props) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const {
    unscheduledOpen,
    sideView,
    sideViewFull,
    toggleUnscheduled,
    toggleSideView,
    closeAll,
  } = usePlannerDrawers(isDesktop);
  const mapAvailability = useMapsStatus();
  const timelineOpen = sideView === 'timeline';
  const panelCollapsed = !isDesktop && !unscheduledOpen;

  const unscheduledIds = useMemo(
    () => content.unscheduledAttractions.map(a => a.id),
    [content.unscheduledAttractions],
  );
  const dayIds = useMemo(
    () => content.days[selectedDayIndex]?.attractions.map(a => a.id) ?? [],
    [content.days, selectedDayIndex],
  );
  const {
    highlight,
    onDragOver: highlightDropTarget,
    clear: clearDropHighlight,
  } = useDropHighlight({
    unscheduledIds,
    dayIndex: selectedDayIndex,
    dayIds,
  });
  const dropHighlighted = highlight === 'unscheduled';

  const tabHover = useDragHoverOpen(tabId => {
    const dayIndex = dayTabIndex(tabId);
    if (dayIndex !== null) {
      onSelectDay(dayIndex);
    } else if (tabId === UNSCHEDULED_TAB_DROPPABLE_ID && !isDesktop) {
      toggleUnscheduled();
    }
  });

  const handleDragStart = (event: DragStartEvent) => {
    closeAll();
    onDragStart(event);
  };
  const handleDragOver = (event: DragOverEvent) => {
    highlightDropTarget(event);
    tabHover.hover(event.over?.id);
    onDragOver(event);
  };
  const handleDragEnd = (event: DragEndEvent) => {
    tabHover.cancel();
    clearDropHighlight();
    onDragEnd(event);
  };
  const handleDragCancel = () => {
    tabHover.cancel();
    clearDropHighlight();
    onDragCancel();
  };

  const activeAttraction = useMemo(
    () => (activeAttractionId ? getActiveAttraction() : undefined),
    [activeAttractionId, getActiveAttraction],
  );

  const addUnscheduled = useCallback(
    () => onAddAttraction(null),
    [onAddAttraction],
  );
  const editUnscheduled = useCallback(
    (attraction: Attraction) => onEditAttraction(null, attraction),
    [onEditAttraction],
  );
  const deleteUnscheduled = useCallback(
    (attractionId: number) => onDeleteAttraction(null, attractionId),
    [onDeleteAttraction],
  );
  const duplicateUnscheduled = useCallback(
    (attraction: Attraction) => onDuplicateAttraction(null, attraction),
    [onDuplicateAttraction],
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={tabFirstCollisionDetection}
      measuring={DROPPABLE_MEASURING}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className={GRID_CLASSES}>
        <PlannerDrawer
          id={UNSCHEDULED_PANEL_ID}
          open={unscheduledOpen}
          inert={
            (panelCollapsed && activeAttractionId === null) ||
            (isDesktop && sideView !== null)
          }
          columnFromLg
          instant={activeAttractionId !== null}
          panelClassName={`flex flex-col overflow-y-auto ${sideView ? 'lg:hidden' : ''} ${dropHighlighted ? 'max-lg:ring-1 max-lg:ring-primary max-lg:ring-inset' : ''} lg:pointer-events-auto lg:col-start-1 lg:row-start-1 lg:h-auto lg:min-h-0 lg:flex-none lg:rounded-l-none lg:rounded-r-2xl lg:border lg:border-l-0 lg:shadow-none ${dropHighlighted ? 'lg:border-primary lg:bg-primary/5' : 'lg:border-border lg:bg-card'}`}
        >
          <UnscheduledPanel
            attractions={content.unscheduledAttractions}
            onAdd={addUnscheduled}
            onEdit={editUnscheduled}
            onDelete={deleteUnscheduled}
            onDuplicate={duplicateUnscheduled}
            dropDisabled={panelCollapsed}
            compactCards={activeAttractionId !== null}
            activeAttractionId={activeAttractionId}
          />
        </PlannerDrawer>

        <section aria-label='每日行程' className={DAY_SECTION_CLASSES}>
          <DayPlanner
            days={content.days}
            selectedIndex={selectedDayIndex}
            onSelectDay={onSelectDay}
            compactCards={activeAttractionId !== null}
            dropHighlighted={highlight === 'day'}
            onEditAttraction={onEditAttraction}
            onDeleteAttraction={onDeleteAttraction}
            onDuplicateAttraction={onDuplicateAttraction}
            {...dayCallbacks}
          />
        </section>

        {isDesktop && (
          <div
            className={`flex flex-col items-start gap-2 pt-10 ${TAB_STRIP_CELL}`}
          >
            <UnscheduledTab
              count={content.unscheduledAttractions.length}
              controlsId={UNSCHEDULED_PANEL_ID}
              onToggle={toggleUnscheduled}
              highlighted={dropHighlighted && !sideView}
              alwaysOpen={!sideView}
              className='h-auto'
            />
            {!sideViewFull && (
              <SideViewTabs
                sideView={sideView}
                mapAvailability={mapAvailability}
                onToggle={toggleSideView}
              />
            )}
          </div>
        )}

        {isDesktop ? (
          sideView && (
            <DesktopSidePanel
              id={SIDE_VIEWS[sideView].panelId}
              full={sideViewFull}
              tab={
                <DrawerTab
                  label={SIDE_VIEWS[sideView].label}
                  controlsId={SIDE_VIEWS[sideView].panelId}
                  expanded
                  selected
                  onToggle={() => toggleSideView(sideView)}
                  className='-mr-5 h-auto self-center'
                />
              }
            >
              {sideView === 'timeline' ? (
                <TripTimeline days={content.days} />
              ) : (
                <DayMapSection
                  tripId={tripId}
                  days={content.days}
                  unscheduledAttractions={content.unscheduledAttractions}
                  activeIndex={selectedDayIndex}
                  onSelectDay={onSelectDay}
                />
              )}
            </DesktopSidePanel>
          )
        ) : (
          <PlannerDrawer
            id={SIDE_VIEWS.timeline.panelId}
            open={timelineOpen}
            inert={!timelineOpen}
            panelClassName='flex flex-col overflow-hidden'
          >
            <TripTimeline days={content.days} />
          </PlannerDrawer>
        )}

        {!isDesktop && (
          <PlannerBottomBar
            unscheduledCount={content.unscheduledAttractions.length}
            unscheduledPanelId={UNSCHEDULED_PANEL_ID}
            timelinePanelId={SIDE_VIEWS.timeline.panelId}
            unscheduledOpen={unscheduledOpen}
            timelineOpen={timelineOpen}
            highlighted={dropHighlighted}
            onToggleUnscheduled={toggleUnscheduled}
            onToggleTimeline={() => toggleSideView('timeline')}
          />
        )}
      </div>

      <DragOverlay>
        {activeAttraction && (
          <div className='rotate-2 opacity-90 shadow-xl'>
            <AttractionCard
              attraction={activeAttraction}
              onEdit={noop}
              onDelete={noop}
              compact
            />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
