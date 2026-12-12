import {
  pointerWithin,
  rectIntersection,
  type CollisionDetection,
  type Collision,
} from '@dnd-kit/core';

import {
  isListDroppableId,
  isTabDroppableId,
  UNSCHEDULED_DROPPABLE_ID,
} from '@/utils/dndIds';

/**
 * Collision detection for the planner, in order of priority:
 *
 * 1. A tab button under the pointer wins: a dragged card is much larger than
 *    a tab and grabbed by its corner handle, so comparing overlapping areas
 *    would always favour the big list under it.
 * 2. While the pointer is anywhere over a list (the unscheduled panel or the
 *    shown day's list), only that list and the cards inside it count, so a
 *    drop anywhere in the list's area works without aiming at its middle.
 *    The unscheduled panel is checked first because on small screens its
 *    drawer overlaps the day.
 * 3. Anywhere else the card's overlap decides.
 */
export const tabFirstCollisionDetection: CollisionDetection = args => {
  const underPointer = pointerWithin(args);

  const overTab = underPointer.filter(collision =>
    isTabDroppableId(collision.id),
  );
  if (overTab.length > 0) {
    return overTab;
  }

  const lists = underPointer.filter(collision =>
    isListDroppableId(collision.id),
  );
  const list: Collision | undefined =
    lists.find(collision => collision.id === UNSCHEDULED_DROPPABLE_ID) ??
    lists[0];
  const listRect = list && args.droppableRects.get(list.id);
  if (list && listRect) {
    return underPointer.filter(({ id }) => {
      const rect = args.droppableRects.get(id);
      return (
        id === list.id ||
        (rect !== undefined &&
          rect.left >= listRect.left &&
          rect.right <= listRect.right &&
          rect.top >= listRect.top &&
          rect.bottom <= listRect.bottom)
      );
    });
  }

  return rectIntersection(args);
};
