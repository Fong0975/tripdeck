import type { UniqueIdentifier } from '@dnd-kit/core';

import type { TripContent } from '@/types';
import { findConnectionsBrokenByMove } from '@/utils/connectionAdjacency';

import {
  isSameList,
  locateAttraction,
  readList,
  type ListContents,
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

/** Counts the connections of `list` that `newIds` would make non-adjacent. */
function countBroken(list: ListContents, newIds: number[]): number {
  return findConnectionsBrokenByMove(
    list.connections,
    list.attractions.map(a => a.id),
    newIds,
  ).length;
}

/**
 * Turns a finished drag into the server action it requires, by comparing where
 * the attraction was with where it ended up.
 *
 * @param before - The trip content the drag started on.
 * @param after - The content with the dragged card at its final position.
 * @param activeId - Id of the dragged attraction.
 * @returns The action, or null when the card did not change position.
 */
export function planMove(
  before: TripContent,
  after: TripContent,
  activeId: UniqueIdentifier,
): MovePlan | null {
  const from = locateAttraction(
    before.days,
    before.unscheduledAttractions,
    activeId,
  );
  const to = locateAttraction(
    after.days,
    after.unscheduledAttractions,
    activeId,
  );
  if (!from || !to) {
    return null;
  }
  const source = readList(before, from.list);
  const sourceIds = source.attractions.map(a => a.id);

  if (isSameList(from.list, to.list)) {
    if (from.index === to.index) {
      return null;
    }
    const orderedIds = readList(after, to.list).attractions.map(a => a.id);
    return {
      type: 'reorder',
      dayId: source.dayId,
      orderedIds,
      brokenConnections: countBroken(source, orderedIds),
    };
  }

  const attractionId = activeId as number;
  const target = readList(before, to.list);
  const targetIds = target.attractions.map(a => a.id);
  return {
    type: 'move',
    attractionId,
    targetDayId: target.dayId,
    targetIndex: to.index,
    brokenConnections:
      countBroken(
        source,
        sourceIds.filter(id => id !== attractionId),
      ) +
      countBroken(target, [
        ...targetIds.slice(0, to.index),
        attractionId,
        ...targetIds.slice(to.index),
      ]),
  };
}
