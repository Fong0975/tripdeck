import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Pencil } from 'lucide-react';
import { type ReactNode, useCallback, useMemo } from 'react';

import { DROP_TARGET_ACTIVE_CLASS } from '@/components/ui/dropTargetStyles';
import IconButton from '@/components/ui/IconButton';
import { useWeatherEnabled } from '@/hooks/useWeatherEnabled';
import type { Attraction, DayPlan, TravelConnection } from '@/types';
import { isPastDate } from '@/utils/date';
import { formatDayDate } from '@/utils/dayLabel';
import { dayListDroppableId } from '@/utils/dndIds';

import AttractionCard from '../AttractionCard';
import TravelConnectionItem from '../TravelConnectionItem';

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
  /** Shown at the end of the day's title row. */
  titleActions?: ReactNode;
  onEditDayNote: (dayIndex: number) => void;
  onEditAttraction: (dayIndex: number, attraction: Attraction) => void;
  onDeleteAttraction: (dayIndex: number, attractionId: number) => void;
  onDuplicateAttraction: (dayIndex: number, attraction: Attraction) => void;
  onEditConnection: (dayIndex: number, connection: TravelConnection) => void;
  onDeleteConnection: (dayIndex: number, connectionId: number) => void;
  onAddConnection: (dayIndex: number, fromId: number, toId: number) => void;
}

/** Builds the lookup key for the connection between two attractions. */
function connectionKey(fromId: number, toId: number): string {
  return `${fromId}->${toId}`;
}

/**
 * The right-hand side of the planner: day switch buttons on top, the
 * selected day's header (date, notes, locations with their weather),
 * and the day's sortable attraction cards with the travel connections
 * between consecutive attractions filling the rest. The day header (title,
 * notes, locations; on one row on short screens) sticks to the top of the scroll area while the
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
  titleActions,
  onEditDayNote,
  onEditAttraction,
  onDeleteAttraction,
  onDuplicateAttraction,
  onEditConnection,
  onDeleteConnection,
  onAddConnection,
}: Props) {
  const day = days[selectedIndex];
  const { setNodeRef } = useDroppable({
    id: dayListDroppableId(selectedIndex),
  });
  const isWeatherEnabled = useWeatherEnabled();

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

  const showWeather = isWeatherEnabled && !isPastDate(day.date);

  return (
    <div className='flex min-h-full shrink-0 grow flex-col gap-3 pt-2 lg:pt-0'>
      <DayTabsBar
        days={days}
        selectedIndex={selectedIndex}
        onSelect={onSelectDay}
      />

      <div className='sticky top-0 z-10 bg-background px-1 py-2 short:flex short:items-start short:gap-3 short:py-1'>
        {/* On short screens the row dissolves so the actions can follow the
            notes at the far end of the header. */}
        <div className='flex items-center justify-between gap-2 short:contents'>
          <h2 className='flex flex-wrap items-baseline gap-x-3 text-2xl font-bold text-foreground short:shrink-0 short:text-lg short:leading-10'>
            第 {day.day} 天
            <span className='text-base font-normal text-muted-foreground'>
              {formatDayDate(day.date, 'M/d (EEE)')}
            </span>
          </h2>
          {titleActions && (
            <div className='flex shrink-0 items-center gap-1 short:order-last'>
              {titleActions}
            </div>
          )}
        </div>

        <DayNotesSection
          day={day}
          actions={
            <IconButton
              label='編輯當日設定'
              size='sm'
              onClick={() => onEditDayNote(selectedIndex)}
            >
              <Pencil size={14} />
            </IconButton>
          }
        >
          {day.locations.length > 0 && (
            <LocationChips
              locations={day.locations}
              date={day.date}
              showWeather={showWeather}
            />
          )}
        </DayNotesSection>
      </div>

      <div
        ref={setNodeRef}
        className={`flex min-h-50 shrink-0 grow flex-col rounded-2xl border p-3 transition-colors ${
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
                        <div className='h-4 border-l border-dashed border-muted-foreground/40' />
                      </div>
                      <button
                        onClick={() =>
                          onAddConnection(
                            selectedIndex,
                            attraction.id,
                            nextAttraction.id,
                          )
                        }
                        className='py-0.5 text-xs text-muted-foreground transition-colors hover:text-primary pointer-coarse:-my-1 pointer-coarse:min-h-10'
                      >
                        + 新增移動資訊
                      </button>
                    </div>
                  ))}
              </div>
            );
          })}
        </SortableContext>
      </div>
    </div>
  );
}
