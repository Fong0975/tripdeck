import {
  DndContext,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useCallback, useMemo } from 'react';

import AttractionCard from '@/components/AttractionCard';
import DayPlanner from '@/components/DayPlanner';
import UnscheduledPanel from '@/components/UnscheduledPanel';
import type { Attraction, TripContent } from '@/types';

import type { BoardCallbacks } from './useBoardHandlers';

const noop = () => {};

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
 * The planner screen: unscheduled attractions on the left (one third) and
 * the selected day's itinerary on the right (two thirds), inside one drag
 * context so cards can move between them. Stacks vertically on narrow
 * screens.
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
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      <div className='grid grid-cols-1 gap-6 lg:h-full lg:min-h-0 lg:grid-cols-3'>
        <div className='flex flex-col lg:col-span-1 lg:min-h-0 lg:overflow-y-auto'>
          <UnscheduledPanel
            attractions={content.unscheduledAttractions}
            onAdd={addUnscheduled}
            onEdit={editUnscheduled}
            onDelete={deleteUnscheduled}
            onDuplicate={duplicateUnscheduled}
          />
        </div>

        <div className='flex flex-col lg:col-span-2 lg:min-h-0 lg:overflow-y-auto'>
          <DayPlanner
            days={content.days}
            selectedIndex={selectedDayIndex}
            onSelectDay={onSelectDay}
            onAddAttraction={onAddAttraction}
            onEditAttraction={onEditAttraction}
            onDeleteAttraction={onDeleteAttraction}
            onDuplicateAttraction={onDuplicateAttraction}
            {...dayCallbacks}
          />
        </div>
      </div>

      <DragOverlay>
        {activeAttraction && (
          <div className='rotate-2 opacity-90 shadow-xl'>
            <AttractionCard
              attraction={activeAttraction}
              onEdit={noop}
              onDelete={noop}
            />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
