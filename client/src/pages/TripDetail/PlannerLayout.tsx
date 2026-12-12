import {
  DndContext,
  DragOverlay,
  MeasuringStrategy,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useCallback, useMemo } from 'react';

import AttractionCard from '@/components/AttractionCard';
import DayPlanner from '@/components/DayPlanner';
import TripTimeline from '@/components/TripTimeline';
import UnscheduledPanel from '@/components/UnscheduledPanel';
import UnscheduledTab from '@/components/UnscheduledPanel/UnscheduledTab';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { Attraction, TripContent } from '@/types';

import { tabFirstCollisionDetection } from './collisionDetection';
import DesktopTimelinePanel from './DesktopTimelinePanel';
import DrawerTab from './DrawerTab';
import PlannerDrawer from './PlannerDrawer';
import type { BoardCallbacks } from './useBoardHandlers';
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
const TIMELINE_PANEL_ID = 'timeline-panel';

/**
 * Large screens place the unscheduled list, a narrow strip holding the
 * drawer tabs, and the day itinerary side by side; the unscheduled column is
 * about a third of the width, kept between 20rem and 30rem.
 */
const GRID_CLASSES =
  'lg:grid lg:h-full lg:min-h-0 lg:grid-cols-[clamp(20rem,32%,30rem)_3.5rem_minmax(0,1fr)] lg:grid-rows-1';

/** Grid cells of the three large-screen columns. */
const TAB_STRIP_CELL = 'lg:col-start-2 lg:row-start-1';

interface Props extends BoardCallbacks {
  content: TripContent;
  selectedDayIndex: number;
  onSelectDay: (dayIndex: number) => void;
  sensors: Parameters<typeof DndContext>[0]['sensors'];
  onDragStart: (event: DragStartEvent) => void;
  onDragEnd: (event: DragEndEvent) => void;
  activeAttractionId: number | null;
  getActiveAttraction: () => Attraction | undefined;
}

/**
 * The planner screen: the unscheduled attractions, the selected day's
 * itinerary and the trip timeline inside one drag context, so cards can move
 * between the lists.
 *
 * On large screens the unscheduled list is a bordered column flush with the
 * left edge, with its tab ("未排程景點") and the timeline's tab one under the
 * other on its right edge; the itinerary fills the rest. Clicking the
 * timeline tab swaps the timeline into the unscheduled column (same width,
 * scrolling both ways); clicking it again expands the timeline into a drawer
 * over the whole planner body (it never covers what is above it) with its
 * tab on the right edge, and once more shrinks it back. The unscheduled tab
 * brings the list back.
 *
 * On small screens only the day itinerary is shown and both panels are
 * drawers hidden past the left edge, their tabs showing one under the other;
 * opening one closes the other. The unscheduled tab is also a drop target
 * for sending a card back. Starting to drag a card closes the panels so the
 * target day is reachable. While collapsed the unscheduled drawer no longer
 * accepts drops: its droppables were measured while it was open and would
 * otherwise swallow drops meant for the day.
 */
export default function PlannerLayout({
  content,
  selectedDayIndex,
  onSelectDay,
  sensors,
  onDragStart,
  onDragEnd,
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
    timelineOpen,
    timelineInColumn,
    timelineOverlay,
    toggleUnscheduled,
    toggleTimeline,
    closeAll,
  } = usePlannerDrawers(isDesktop);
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
    onDragOver: handleDragOver,
    clear: clearDropHighlight,
  } = useDropHighlight({
    unscheduledIds,
    dayIndex: selectedDayIndex,
    dayIds,
  });
  const dropHighlighted = highlight === 'unscheduled';

  const handleDragStart = (event: DragStartEvent) => {
    closeAll();
    onDragStart(event);
  };
  const handleDragEnd = (event: DragEndEvent) => {
    clearDropHighlight();
    onDragEnd(event);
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
      onDragCancel={clearDropHighlight}
    >
      <div className={GRID_CLASSES}>
        <PlannerDrawer
          id={UNSCHEDULED_PANEL_ID}
          open={unscheduledOpen}
          inert={
            (panelCollapsed && activeAttractionId === null) ||
            (isDesktop && timelineOpen)
          }
          columnFromLg
          panelClassName={`flex flex-col overflow-y-auto ${timelineOpen ? 'lg:hidden' : ''} ${dropHighlighted ? 'max-lg:ring-1 max-lg:ring-primary max-lg:ring-inset' : ''} lg:pointer-events-auto lg:col-start-1 lg:row-start-1 lg:h-auto lg:min-h-0 lg:flex-none lg:rounded-l-none lg:rounded-r-2xl lg:border lg:border-l-0 lg:shadow-none ${dropHighlighted ? 'lg:border-primary lg:bg-primary/5' : 'lg:border-border lg:bg-card'}`}
          tab={
            !isDesktop && (
              <UnscheduledTab
                count={content.unscheduledAttractions.length}
                controlsId={UNSCHEDULED_PANEL_ID}
                expanded={unscheduledOpen}
                onToggle={toggleUnscheduled}
                dropDisabled={unscheduledOpen}
                className='mt-10 h-44 self-start'
              />
            )
          }
        >
          <UnscheduledPanel
            attractions={content.unscheduledAttractions}
            onAdd={addUnscheduled}
            onEdit={editUnscheduled}
            onDelete={deleteUnscheduled}
            onDuplicate={duplicateUnscheduled}
            dropDisabled={panelCollapsed}
            compactCards={activeAttractionId !== null}
          />
        </PlannerDrawer>

        <section
          aria-label='每日行程'
          className='flex min-w-0 flex-col lg:col-start-3 lg:row-start-1 lg:min-h-0 lg:overflow-y-auto lg:pr-(--planner-pr) lg:pl-4'
        >
          <DayPlanner
            days={content.days}
            selectedIndex={selectedDayIndex}
            onSelectDay={onSelectDay}
            compactCards={activeAttractionId !== null}
            dropHighlighted={highlight === 'day'}
            onAddAttraction={onAddAttraction}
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
              expanded={false}
              onToggle={toggleUnscheduled}
              dropDisabled={false}
              highlighted={dropHighlighted && !timelineOpen}
              alwaysOpen={!timelineOpen}
              showChevrons={false}
              className='h-auto'
            />
            {!timelineOverlay && (
              <DrawerTab
                label='行程時間軸'
                controlsId={TIMELINE_PANEL_ID}
                expanded={false}
                ariaLabel={
                  timelineInColumn ? '全螢幕展開行程時間軸' : undefined
                }
                selected={timelineOpen}
                showChevrons={timelineInColumn}
                onToggle={toggleTimeline}
                className='h-auto'
              />
            )}
          </div>
        )}

        {isDesktop ? (
          <DesktopTimelinePanel
            id={TIMELINE_PANEL_ID}
            open={timelineOpen}
            full={timelineOverlay}
            tab={
              <DrawerTab
                label='行程時間軸'
                controlsId={TIMELINE_PANEL_ID}
                expanded
                selected
                onToggle={toggleTimeline}
                className='-mr-5 h-auto self-center'
              />
            }
          >
            <TripTimeline days={content.days} />
          </DesktopTimelinePanel>
        ) : (
          <PlannerDrawer
            id={TIMELINE_PANEL_ID}
            open={timelineOpen}
            inert={!timelineOpen}
            panelClassName='flex flex-col overflow-hidden'
            tab={
              <DrawerTab
                label='行程時間軸'
                controlsId={TIMELINE_PANEL_ID}
                expanded={timelineOpen}
                selected={timelineOpen}
                onToggle={toggleTimeline}
                className='mt-56 h-auto self-start'
              />
            }
          >
            <TripTimeline days={content.days} />
          </PlannerDrawer>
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
