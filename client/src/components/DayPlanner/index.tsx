import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { useCallback, useMemo } from 'react';

import { DROP_TARGET_ACTIVE_CLASS } from '@/components/ui/dropTargetStyles';
import { useMapsStatus } from '@/hooks/useMapsStatus';
import { useWeatherEnabled } from '@/hooks/useWeatherEnabled';
import type { Attraction, DayPlan, TravelConnection } from '@/types';
import { isPastDate } from '@/utils/date';
import { formatDayDate } from '@/utils/dayLabel';
import { dayListDroppableId } from '@/utils/dndIds';

import AttractionCard from '../AttractionCard';
import DayWeather from '../DayWeather';
import TravelConnectionItem from '../TravelConnectionItem';

import DayActions from './DayActions';
import DayNotesSection from './DayNotesSection';
import DayTabsBar from './DayTabsBar';
import LocationChips from './LocationChips';

interface Props {
  days: DayPlan[];
  /** Index into `days` of the day shown below the tab bar. */
  selectedIndex: number;
  onSelectDay: (dayIndex: number) => void;
  /** Shows the day's cards as titles only, e.g. while one is being dragged. */
  compactCards?: boolean;
  /** Frames the day's list as the target of the card being dragged. */
  dropHighlighted?: boolean;
  onEditDayNote: (dayIndex: number) => void;
  onOpenDayMap: (dayIndex: number) => void;
  onAddAttraction: (dayIndex: number) => void;
  onEditAttraction: (dayIndex: number, attraction: Attraction) => void;
  onDeleteAttraction: (dayIndex: number, attractionId: number) => void;
  onDuplicateAttraction: (dayIndex: number, attraction: Attraction) => void;
  onEditConnection: (dayIndex: number, connection: TravelConnection) => void;
  onDeleteConnection: (dayIndex: number, connectionId: number) => void;
  onAddConnection: (dayIndex: number, fromId: number, toId: number) => void;
  onAddLocation: (dayIndex: number, name: string) => void;
  onUpdateLocation: (
    dayIndex: number,
    locationId: number,
    name: string,
  ) => void;
  onDeleteLocation: (dayIndex: number, locationId: number) => void;
}

/** Builds the lookup key for the connection between two attractions. */
function connectionKey(fromId: number, toId: number): string {
  return `${fromId}->${toId}`;
}

/**
 * The right-hand side of the planner: day switch buttons on top, the
 * selected day's header (date, notes, map, locations, weather) below them,
 * and the day's sortable attraction cards with the travel connections
 * between consecutive attractions filling the rest. The day header (title,
 * notes, locations, weather) sticks to the top of the scroll area while the
 * day tabs scroll away and return once scrolled back to the top. While a
 * card is being dragged the cards shrink to their titles so the order is
 * easy to compare. Every callback handed to the cards is kept referentially
 * stable so they stay memoized.
 */
export default function DayPlanner({
  days,
  selectedIndex,
  onSelectDay,
  compactCards = false,
  dropHighlighted = false,
  onEditDayNote,
  onOpenDayMap,
  onAddAttraction,
  onEditAttraction,
  onDeleteAttraction,
  onDuplicateAttraction,
  onEditConnection,
  onDeleteConnection,
  onAddConnection,
  onAddLocation,
  onUpdateLocation,
  onDeleteLocation,
}: Props) {
  const day = days[selectedIndex];
  const { setNodeRef } = useDroppable({
    id: dayListDroppableId(selectedIndex),
  });
  const isWeatherEnabled = useWeatherEnabled();
  const mapAvailability = useMapsStatus();

  const attractionIds = useMemo(
    () => day?.attractions.map(a => a.id) ?? [],
    [day?.attractions],
  );

  const connectionsByPair = useMemo(() => {
    const map = new Map<string, TravelConnection>();
    for (const c of day?.connections ?? []) {
      const key = connectionKey(c.fromAttractionId, c.toAttractionId);
      // Keep the first match, mirroring `Array.prototype.find` semantics.
      if (!map.has(key)) {
        map.set(key, c);
      }
    }
    return map;
  }, [day?.connections]);

  const handleEditAttraction = useCallback(
    (attraction: Attraction) => onEditAttraction(selectedIndex, attraction),
    [selectedIndex, onEditAttraction],
  );
  const handleDeleteAttraction = useCallback(
    (attractionId: number) => onDeleteAttraction(selectedIndex, attractionId),
    [selectedIndex, onDeleteAttraction],
  );
  const handleDuplicateAttraction = useCallback(
    (attraction: Attraction) =>
      onDuplicateAttraction(selectedIndex, attraction),
    [selectedIndex, onDuplicateAttraction],
  );
  const handleEditConnection = useCallback(
    (connection: TravelConnection) =>
      onEditConnection(selectedIndex, connection),
    [selectedIndex, onEditConnection],
  );
  const handleDeleteConnection = useCallback(
    (connectionId: number) => onDeleteConnection(selectedIndex, connectionId),
    [selectedIndex, onDeleteConnection],
  );

  if (!day) {
    return null;
  }

  return (
    <div className='flex min-h-full flex-1 flex-col gap-3 pt-6 lg:pt-0'>
      <DayTabsBar
        days={days}
        selectedIndex={selectedIndex}
        onSelect={onSelectDay}
      />

      <div className='sticky top-0 z-10 bg-background px-1 py-2'>
        <h2 className='flex flex-wrap items-baseline gap-x-3 text-2xl font-bold text-foreground'>
          第 {day.day} 天
          <span className='text-base font-normal text-muted-foreground'>
            {formatDayDate(day.date, 'M/d (EEE)')}
          </span>
        </h2>

        <DayNotesSection
          day={day}
          actions={
            <DayActions
              onEdit={() => onEditDayNote(selectedIndex)}
              onOpenMap={() => onOpenDayMap(selectedIndex)}
              mapAvailability={mapAvailability}
            />
          }
        >
          <LocationChips
            locations={day.locations}
            dayIndex={selectedIndex}
            onAdd={onAddLocation}
            onUpdate={onUpdateLocation}
            onDelete={onDeleteLocation}
          />
        </DayNotesSection>

        {isWeatherEnabled &&
          !isPastDate(day.date) &&
          day.locations.length > 0 && (
            <DayWeather locations={day.locations} date={day.date} />
          )}
      </div>

      <div
        ref={setNodeRef}
        className={`flex min-h-50 flex-1 flex-col rounded-2xl border p-3 transition-colors ${
          dropHighlighted ? DROP_TARGET_ACTIVE_CLASS : 'border-transparent'
        }`}
      >
        <SortableContext
          items={attractionIds}
          strategy={verticalListSortingStrategy}
        >
          {day.attractions.map((attraction, i) => {
            const nextAttraction = day.attractions[i + 1];
            const conn = nextAttraction
              ? connectionsByPair.get(
                  connectionKey(attraction.id, nextAttraction.id),
                )
              : undefined;

            return (
              <div key={attraction.id}>
                <AttractionCard
                  attraction={attraction}
                  onEdit={handleEditAttraction}
                  onDelete={handleDeleteAttraction}
                  onDuplicate={handleDuplicateAttraction}
                  compact={compactCards}
                />
                {nextAttraction &&
                  (conn ? (
                    <TravelConnectionItem
                      connection={conn}
                      onEdit={handleEditConnection}
                      onDelete={handleDeleteConnection}
                    />
                  ) : (
                    <div className='my-1 flex items-center gap-2 px-3'>
                      <div className='flex w-6 shrink-0 flex-col items-center'>
                        <div className='h-4 w-px bg-border' />
                      </div>
                      <button
                        onClick={() =>
                          onAddConnection(
                            selectedIndex,
                            attraction.id,
                            nextAttraction.id,
                          )
                        }
                        className='py-0.5 text-xs text-muted-foreground transition-colors hover:text-primary'
                      >
                        + 新增移動資訊
                      </button>
                    </div>
                  ))}
              </div>
            );
          })}
        </SortableContext>

        <button
          onClick={() => onAddAttraction(selectedIndex)}
          className='mt-2 flex items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border py-2 text-sm text-muted-foreground transition-all hover:border-primary/50 hover:bg-primary/5 hover:text-primary'
        >
          <Plus size={15} />
          新增景點
        </button>
      </div>
    </div>
  );
}
