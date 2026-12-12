import {
  pointerWithin,
  rectIntersection,
  type CollisionDetection,
} from '@dnd-kit/core';

import { isTabDroppableId } from '@/utils/dndIds';

/**
 * Collision detection for the planner. A tab button wins as soon as the
 * pointer is over it: a dragged card is much larger than a tab and grabbed
 * by its corner handle, so comparing overlapping areas would always favour
 * the big list under it. Anywhere else the card's overlap decides.
 */
export const tabFirstCollisionDetection: CollisionDetection = args => {
  const overTab = pointerWithin(args).filter(collision =>
    isTabDroppableId(collision.id),
  );
  return overTab.length > 0 ? overTab : rectIntersection(args);
};
