import type { UniqueIdentifier } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';

import type { Attraction, TripContent } from '@/types';

import {
  crossListInsertIndex,
  isSameList,
  readList,
  resolveDropTarget,
  type ListRef,
} from './dragTarget';

/** Returns `content` with the attractions of one list replaced. */
function withList(
  content: TripContent,
  ref: ListRef,
  attractions: Attraction[],
): TripContent {
  if (ref.kind === 'unscheduled') {
    return { ...content, unscheduledAttractions: attractions };
  }
  return {
    ...content,
    days: content.days.map((day, index) =>
      index === ref.dayIndex ? { ...day, attractions } : day,
    ),
  };
}

/**
 * Moves the dragged card to where releasing it over `overId` would put it.
 * Connections are left as they are; only the order of the cards changes.
 * Within the unscheduled list a card only moves inside its category group,
 * since that list is shown grouped and dragging never changes the category.
 *
 * @param content - The trip content to move the card in.
 * @param activeId - Id of the dragged attraction.
 * @param overId - Id of the droppable it is over.
 * @param insertAfter - When coming from another list, lands after the card
 * it is over instead of before it.
 * @returns The new content, or `content` itself when nothing moves.
 */
export function placeDraggedCard(
  content: TripContent,
  activeId: UniqueIdentifier,
  overId: UniqueIdentifier,
  insertAfter = false,
): TripContent {
  const drop = resolveDropTarget(
    content.days,
    content.unscheduledAttractions,
    activeId,
    overId,
  );
  if (!drop) {
    return content;
  }
  const { source, sourceIndex, target, overIndex } = drop;
  const sourceCards = readList(content, source).attractions;

  if (isSameList(source, target)) {
    if (overIndex === null || overIndex === sourceIndex) {
      return content;
    }
    if (
      source.kind === 'unscheduled' &&
      sourceCards[sourceIndex].categoryId !== sourceCards[overIndex].categoryId
    ) {
      return content;
    }
    return withList(
      content,
      source,
      arrayMove(sourceCards, sourceIndex, overIndex),
    );
  }

  const card = sourceCards[sourceIndex];
  const targetCards = readList(content, target).attractions;
  const index = crossListInsertIndex(drop, targetCards.length, insertAfter);
  const removed = withList(
    content,
    source,
    sourceCards.filter(a => a !== card),
  );
  return withList(removed, target, [
    ...targetCards.slice(0, index),
    card,
    ...targetCards.slice(index),
  ]);
}
