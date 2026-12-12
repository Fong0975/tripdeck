import {
  DndContext,
  DragOverlay,
  MeasuringStrategy,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useCallback, useMemo, useState } from 'react';

import AttractionCard from '@/components/AttractionCard';
import DayPlanner from '@/components/DayPlanner';
import UnscheduledPanel from '@/components/UnscheduledPanel';
import UnscheduledTab from '@/components/UnscheduledPanel/UnscheduledTab';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { Attraction, TripContent } from '@/types';

import { tabFirstCollisionDetection } from './collisionDetection';
import type { BoardCallbacks } from './useBoardHandlers';

const noop = () => {};

/**
 * Cards change height when the day's cards shrink right after a drag starts,
 * so droppables are re-measured throughout the drag instead of only once.
 */
const DROPPABLE_MEASURING = {
  droppable: { strategy: MeasuringStrategy.Always },
};

const DESKTOP_QUERY = '(min-width: 1024px)';
const PANEL_ID = 'unscheduled-panel';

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
 * The planner screen: unscheduled attractions on the left and the selected
 * day's itinerary on the right, inside one drag context so cards can move
 * between them. On large screens the left column is about a third of the width
 * but kept between 20rem and 30rem, so it stays usable on narrow windows and
 * does not grow too wide on large ones. Only the unscheduled list is a
 * bordered block; the itinerary has no block styling.
 *
 * On small screens only the day itinerary is shown.
 * The unscheduled list is a drawer inside the planner body (it never covers
 * what is above it), hidden past the left edge with only its tab showing.
 * The tab is attached to the drawer's right edge, so opening slides both out
 * like a pulled-open index tab; it is also a drop target for sending a card
 * back. Starting to drag a card out of the drawer collapses it so the target
 * day is reachable. While collapsed it no longer accepts drops: its
 * droppables were measured while it was open and would otherwise swallow
 * drops meant for the day.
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const panelCollapsed = !isDesktop && !mobileOpen;

  const handleDragStart = (event: DragStartEvent) => {
    setMobileOpen(false);
    onDragStart(event);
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
      onDragEnd={onDragEnd}
    >
      <div className='lg:grid lg:h-full lg:min-h-0 lg:grid-cols-[clamp(20rem,32%,30rem)_minmax(0,1fr)] lg:gap-6'>
        <div
          className={`pointer-events-none absolute inset-y-0 left-0 z-40 flex w-full transition-transform duration-200 lg:contents ${
            mobileOpen ? 'translate-x-0' : 'translate-x-[calc(3.5rem-100%)]'
          }`}
        >
          <aside
            id={PANEL_ID}
            inert={panelCollapsed && activeAttractionId === null}
            className={`h-full min-w-0 flex-1 overflow-y-auto bg-background p-4 shadow-xl lg:pointer-events-auto lg:h-auto lg:min-h-0 lg:flex-none lg:rounded-2xl lg:border lg:border-border lg:bg-card lg:shadow-none ${
              mobileOpen ? 'pointer-events-auto' : ''
            }`}
          >
            <UnscheduledPanel
              attractions={content.unscheduledAttractions}
              onAdd={addUnscheduled}
              onEdit={editUnscheduled}
              onDelete={deleteUnscheduled}
              onDuplicate={duplicateUnscheduled}
              dropDisabled={panelCollapsed}
            />
          </aside>

          <UnscheduledTab
            count={content.unscheduledAttractions.length}
            controlsId={PANEL_ID}
            expanded={mobileOpen}
            onToggle={() => setMobileOpen(open => !open)}
            dropDisabled={isDesktop || mobileOpen}
          />
        </div>

        <section
          aria-label='每日行程'
          className='flex min-w-0 flex-col lg:min-h-0 lg:overflow-y-auto'
        >
          <DayPlanner
            days={content.days}
            selectedIndex={selectedDayIndex}
            onSelectDay={onSelectDay}
            compactCards={activeAttractionId !== null}
            onAddAttraction={onAddAttraction}
            onEditAttraction={onEditAttraction}
            onDeleteAttraction={onDeleteAttraction}
            onDuplicateAttraction={onDuplicateAttraction}
            {...dayCallbacks}
          />
        </section>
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
