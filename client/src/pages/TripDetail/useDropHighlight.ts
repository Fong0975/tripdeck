import type { DragOverEvent, UniqueIdentifier } from '@dnd-kit/core';
import { useCallback, useState } from 'react';

import {
  dayListDroppableId,
  UNSCHEDULED_DROPPABLE_ID,
  UNSCHEDULED_TAB_DROPPABLE_ID,
} from '@/utils/dndIds';

/** The drop target framed while a card is dragged over it. */
export type DropHighlight = 'unscheduled' | 'day' | null;

/** Ids of the attractions in the two lists a card can be dropped into. */
export interface DropLists {
  /** Attractions in the unscheduled list. */
  unscheduledIds: readonly number[];
  /** Index of the day shown in the planner. */
  dayIndex: number;
  /** Attractions of that day. */
  dayIds: readonly number[];
}

/**
 * Which list a drag over `overId` would drop into, if any: the unscheduled
 * list (its panel, its tab or one of its cards) or the shown day (its list or
 * one of its cards).
 */
export function dropTargetOf(
  overId: UniqueIdentifier | undefined,
  { unscheduledIds, dayIndex, dayIds }: DropLists,
): DropHighlight {
  if (
    overId === UNSCHEDULED_DROPPABLE_ID ||
    overId === UNSCHEDULED_TAB_DROPPABLE_ID ||
    (typeof overId === 'number' && unscheduledIds.includes(overId))
  ) {
    return 'unscheduled';
  }
  if (
    overId === dayListDroppableId(dayIndex) ||
    (typeof overId === 'number' && dayIds.includes(overId))
  ) {
    return 'day';
  }
  return null;
}

/**
 * Tracks which drop target the dragged card is over, so it can be framed.
 * A card is never framed over the list it already belongs to, since moving
 * within a list is only a reorder.
 *
 * @param lists - Ids of the cards in the unscheduled list and the shown day.
 * @returns The framed target, a `onDragOver` handler, and a `clear` to call
 * when the drag ends or is cancelled.
 */
export function useDropHighlight(lists: DropLists) {
  const [highlight, setHighlight] = useState<DropHighlight>(null);
  const { unscheduledIds, dayIndex, dayIds } = lists;

  const onDragOver = useCallback(
    ({ active, over }: DragOverEvent) => {
      const target = dropTargetOf(over?.id, {
        unscheduledIds,
        dayIndex,
        dayIds,
      });
      const activeId = active.id as number;
      const ownList =
        target === 'unscheduled'
          ? unscheduledIds.includes(activeId)
          : dayIds.includes(activeId);
      setHighlight(target && !ownList ? target : null);
    },
    [unscheduledIds, dayIndex, dayIds],
  );
  const clear = useCallback(() => setHighlight(null), []);

  return { highlight, onDragOver, clear };
}
