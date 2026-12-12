import type { UniqueIdentifier } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';

import type { Attraction, TravelConnection, TripContent } from '@/types';
import { findConnectionsBrokenByMove } from '@/utils/connectionAdjacency';

import {
  crossListInsertIndex,
  isSameList,
  resolveDropTarget,
  type ListRef,
} from './dragTarget';

/** What a finished drag asks the server to do. */
export type MovePlan =
  | {
      type: 'reorder';
      /** The reordered day, or null for the unscheduled list. */
      dayId: number | null;
      orderedIds: number[];
      /** Connections that stop being adjacent (and are removed) by the move. */
      brokenConnections: number;
    }
  | {
      type: 'move';
      attractionId: number;
      /** The day moved into, or null for the unscheduled list. */
      targetDayId: number | null;
      targetIndex: number;
      brokenConnections: number;
    };

/** The attractions, connections and day id of one list of the content. */
interface ListContents {
  dayId: number | null;
  attractions: Attraction[];
  connections: TravelConnection[];
}

/** Reads the list a {@link ListRef} points at. */
function readList(content: TripContent, ref: ListRef): ListContents {
  if (ref.kind === 'unscheduled') {
    return {
      dayId: null,
      attractions: content.unscheduledAttractions,
      connections: [],
    };
  }
  const day = content.days[ref.dayIndex];
  return {
    dayId: day.id,
    attractions: day.attractions,
    connections: day.connections,
  };
}

/** Counts the connections of `list` that `newIds` would make non-adjacent. */
function countBroken(list: ListContents, newIds: number[]): number {
  return findConnectionsBrokenByMove(
    list.connections,
    list.attractions.map(a => a.id),
    newIds,
  ).length;
}

/**
 * Turns a finished drag into the server action it requires.
 *
 * @param content - The trip content the drag happened on.
 * @param activeId - Id of the dragged attraction.
 * @param overId - Id of the droppable it was released over.
 * @returns The action, or null when the drop changes nothing.
 */
export function planMove(
  content: TripContent,
  activeId: UniqueIdentifier,
  overId: UniqueIdentifier,
): MovePlan | null {
  const drop = resolveDropTarget(
    content.days,
    content.unscheduledAttractions,
    activeId,
    overId,
  );
  if (!drop) {
    return null;
  }
  const attractionId = activeId as number;
  const source = readList(content, drop.source);

  if (isSameList(drop.source, drop.target)) {
    const { sourceIndex, overIndex } = drop;
    if (overIndex === null || overIndex === sourceIndex) {
      return null;
    }
    const orderedIds = arrayMove(
      source.attractions,
      sourceIndex,
      overIndex,
    ).map(a => a.id);
    return {
      type: 'reorder',
      dayId: source.dayId,
      orderedIds,
      brokenConnections: countBroken(source, orderedIds),
    };
  }

  const target = readList(content, drop.target);
  const targetIndex = crossListInsertIndex(drop, target.attractions.length);
  const targetIds = target.attractions.map(a => a.id);
  return {
    type: 'move',
    attractionId,
    targetDayId: target.dayId,
    targetIndex,
    brokenConnections:
      countBroken(
        source,
        source.attractions.map(a => a.id).filter(id => id !== attractionId),
      ) +
      countBroken(target, [
        ...targetIds.slice(0, targetIndex),
        attractionId,
        ...targetIds.slice(targetIndex),
      ]),
  };
}
