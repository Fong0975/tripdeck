import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { useMemo } from 'react';

import type { Attraction } from '@/types';
import { UNSCHEDULED_DROPPABLE_ID } from '@/utils/dndIds';

import AttractionCard from '../AttractionCard';

interface Props {
  attractions: Attraction[];
  onAdd: () => void;
  onEdit: (attraction: Attraction) => void;
  onDelete: (attractionId: number) => void;
  onDuplicate: (attraction: Attraction) => void;
  /** Stops the panel from accepting drops, e.g. while it is collapsed away. */
  dropDisabled?: boolean;
}

/**
 * The left-hand side of the planner: attractions that are not on any day
 * yet. Cards start collapsed to their title, can be sorted here, and can be
 * dragged onto a day (or back from one).
 */
export default function UnscheduledPanel({
  attractions,
  onAdd,
  onEdit,
  onDelete,
  onDuplicate,
  dropDisabled = false,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: UNSCHEDULED_DROPPABLE_ID,
    disabled: dropDisabled,
  });
  const attractionIds = useMemo(
    () => attractions.map(a => a.id),
    [attractions],
  );

  return (
    <section
      aria-label='未排程景點'
      className='flex min-h-0 flex-1 flex-col gap-3'
    >
      <div className='flex items-center justify-between px-1'>
        <h2 className='text-sm font-semibold text-foreground'>
          未排程景點
          <span className='ml-1.5 text-xs font-normal text-muted-foreground'>
            {attractions.length}
          </span>
        </h2>
      </div>

      <div
        ref={setNodeRef}
        className={`flex min-h-50 flex-1 flex-col rounded-2xl p-3 transition-colors ${
          /* v8 ignore next 3 -- isOver drag-over styling requires simulating an active dnd-kit drag state */
          isOver
            ? 'border-2 border-dashed border-primary/30 bg-primary/5'
            : 'border-2 border-transparent bg-muted/30'
        }`}
      >
        <SortableContext
          items={attractionIds}
          strategy={verticalListSortingStrategy}
          disabled={{ droppable: dropDisabled }}
        >
          <div className='flex flex-col gap-2'>
            {attractions.map(attraction => (
              <AttractionCard
                key={attraction.id}
                attraction={attraction}
                collapsible
                onEdit={onEdit}
                onDelete={onDelete}
                onDuplicate={onDuplicate}
              />
            ))}
          </div>
        </SortableContext>

        {attractions.length === 0 && (
          <p className='px-2 py-6 text-center text-sm text-muted-foreground'>
            尚無未排程景點，可新增景點，或把卡片拖曳到這裡
          </p>
        )}

        <button
          onClick={onAdd}
          className='mt-2 flex items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border py-2 text-sm text-muted-foreground transition-all hover:border-primary/50 hover:bg-primary/5 hover:text-primary'
        >
          <Plus size={15} />
          新增景點
        </button>
      </div>
    </section>
  );
}
