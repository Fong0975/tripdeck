import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { useMemo } from 'react';

import { useAttractionCategoryList } from '@/components/AttractionCategories/AttractionCategoriesContext';
import IconButton from '@/components/ui/IconButton';
import type { Attraction } from '@/types';
import { UNSCHEDULED_DROPPABLE_ID } from '@/utils/dndIds';

import AttractionCard from '../AttractionCard';

import CategoryGroup from './CategoryGroup';
import { groupByCategory } from './groupByCategory';

interface Props {
  attractions: Attraction[];
  onAdd: () => void;
  onEdit: (attraction: Attraction) => void;
  onDelete: (attractionId: number) => void;
  onDuplicate: (attraction: Attraction) => void;
  /** Stops the panel from accepting drops, e.g. while it is collapsed away. */
  dropDisabled?: boolean;
  /** Shows the cards as titles only, e.g. while one is being dragged. */
  compactCards?: boolean;
  /** Id of the card being dragged; its group is kept open. */
  activeAttractionId?: number | null;
}

/**
 * The left-hand side of the planner: attractions that are not on any day
 * yet, grouped into collapsible sections by category (a flat list while no
 * category exists). Cards start collapsed to their title, can be sorted
 * within their group, and can be dragged onto a day (or back from one).
 */
export default function UnscheduledPanel({
  attractions,
  onAdd,
  onEdit,
  onDelete,
  onDuplicate,
  dropDisabled = false,
  compactCards = false,
  activeAttractionId = null,
}: Props) {
  const { setNodeRef } = useDroppable({
    id: UNSCHEDULED_DROPPABLE_ID,
    disabled: dropDisabled,
  });
  const { categories } = useAttractionCategoryList();
  const groups = useMemo(
    () => groupByCategory(attractions, categories),
    [attractions, categories],
  );

  const renderCards = (cards: Attraction[]) => (
    <SortableContext
      items={cards.map(a => a.id)}
      strategy={verticalListSortingStrategy}
      disabled={{ droppable: dropDisabled }}
    >
      <div className='flex flex-col gap-2'>
        {cards.map(attraction => (
          <AttractionCard
            key={attraction.id}
            attraction={attraction}
            collapsible
            compact={compactCards}
            onEdit={onEdit}
            onDelete={onDelete}
            onDuplicate={onDuplicate}
          />
        ))}
      </div>
    </SortableContext>
  );

  return (
    <section
      ref={setNodeRef}
      aria-label='未排程景點'
      className='flex min-h-full flex-1 flex-col gap-3 p-4'
    >
      <div className='flex items-center justify-between px-1 pb-2'>
        <h2 className='text-base font-semibold text-foreground'>
          未排程景點
          <span className='ml-1.5 text-xs font-normal text-muted-foreground'>
            {attractions.length}
          </span>
        </h2>
        <IconButton
          label='新增景點'
          size='sm'
          onClick={onAdd}
          className='-my-1 pointer-coarse:-my-2'
        >
          <Plus size={18} />
        </IconButton>
      </div>

      <div className='flex min-h-50 flex-1 flex-col'>
        {categories.length === 0 ? (
          renderCards(attractions)
        ) : (
          <div className='flex flex-col gap-3'>
            {groups.map(group => (
              <CategoryGroup
                key={group.category?.id ?? 'uncategorized'}
                category={group.category}
                count={group.attractions.length}
                forceOpen={group.attractions.some(
                  a => a.id === activeAttractionId,
                )}
              >
                {renderCards(group.attractions)}
              </CategoryGroup>
            ))}
          </div>
        )}

        {attractions.length === 0 && (
          <p className='px-2 py-6 text-center text-sm text-muted-foreground'>
            尚無未排程景點，可新增景點，或把卡片拖曳到這裡
          </p>
        )}
      </div>
    </section>
  );
}
