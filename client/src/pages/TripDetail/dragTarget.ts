import type { UniqueIdentifier } from '@dnd-kit/core';

import type { Attraction, TravelConnection, TripContent } from '@/types';
import {
  UNSCHEDULED_DROPPABLE_ID,
  UNSCHEDULED_TAB_DROPPABLE_ID,
} from '@/utils/dndIds';

/** Minimal attraction list shape needed to resolve a drop target. */
interface AttractionList {
  attractions: ReadonlyArray<{ id: number }>;
}

/** An ordered list attractions can sit in: one day, or the unscheduled list. */
export type ListRef =
  { kind: 'day'; dayIndex: number } | { kind: 'unscheduled' };

/** The attractions, connections and day id of one list of the content. */
export interface ListContents {
  /** Id of the day, or null for the unscheduled list. */
  dayId: number | null;
  attractions: Attraction[];
  connections: TravelConnection[];
}

/** Reads the list a {@link ListRef} points at. */
export function readList(content: TripContent, ref: ListRef): ListContents {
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

/** Where a dragged attraction came from and where it was dropped. */
export interface DropTarget {
  /** The list the dragged attraction currently sits in. */
  source: ListRef;
  /** Position of the dragged attraction within its source list. */
  sourceIndex: number;
  /** The list it was dropped on. */
  target: ListRef;
  /**
   * Position, within the target list, of the attraction it was dropped over,
   * or null when it was dropped on the list itself or on a day tab.
   */
  overIndex: number | null;
}

const DAY_DROPPABLE_ID = /^day-(?:tab-)?(\d+)$/;

/** Whether two list references point at the same list. */
export function isSameList(a: ListRef, b: ListRef): boolean {
  return a.kind === 'unscheduled'
    ? b.kind === 'unscheduled'
    : b.kind === 'day' && a.dayIndex === b.dayIndex;
}

/** Finds the list and in-list position of an attraction id. */
export function locateAttraction(
  days: readonly AttractionList[],
  unscheduled: readonly { id: number }[],
  attractionId: UniqueIdentifier,
): { list: ListRef; index: number } | null {
  for (let dayIndex = 0; dayIndex < days.length; dayIndex++) {
    const index = days[dayIndex].attractions.findIndex(
      a => a.id === attractionId,
    );
    if (index !== -1) {
      return { list: { kind: 'day', dayIndex }, index };
    }
  }
  const index = unscheduled.findIndex(a => a.id === attractionId);
  return index === -1 ? null : { list: { kind: 'unscheduled' }, index };
}

/**
 * Resolves a drag-end event's active/over ids into source and target
 * positions. Droppables are the unscheduled panel (`unscheduled`) and its
 * collapsed edge tab (`unscheduled-tab`), a day's
 * attraction list (`day-<dayIndex>`), a day's tab button
 * (`day-tab-<dayIndex>`), and attraction cards keyed by their attraction id.
 *
 * @param days - Trip days in display order.
 * @param unscheduled - The trip's unscheduled attractions in display order.
 * @param activeId - Id of the dragged attraction.
 * @param overId - Id of the droppable it was released over.
 * @returns The resolved positions, or null when either end cannot be found.
 */
export function resolveDropTarget(
  days: readonly AttractionList[],
  unscheduled: readonly { id: number }[],
  activeId: UniqueIdentifier,
  overId: UniqueIdentifier,
): DropTarget | null {
  const source = locateAttraction(days, unscheduled, activeId);
  if (!source) {
    return null;
  }
  const from = { source: source.list, sourceIndex: source.index };

  if (
    overId === UNSCHEDULED_DROPPABLE_ID ||
    overId === UNSCHEDULED_TAB_DROPPABLE_ID
  ) {
    return { ...from, target: { kind: 'unscheduled' }, overIndex: null };
  }

  const dayMatch =
    typeof overId === 'string' ? DAY_DROPPABLE_ID.exec(overId) : null;
  if (dayMatch) {
    const dayIndex = parseInt(dayMatch[1], 10);
    if (dayIndex >= days.length) {
      return null;
    }
    return { ...from, target: { kind: 'day', dayIndex }, overIndex: null };
  }

  const over = locateAttraction(days, unscheduled, overId);
  if (!over) {
    return null;
  }
  return { ...from, target: over.list, overIndex: over.index };
}

/**
 * Index at which a cross-list drop inserts the attraction into the target
 * list: next to the card it was dropped over (before it, unless `insertAfter`),
 * or at the end when dropped on the list itself or a day tab.
 */
export function crossListInsertIndex(
  target: DropTarget,
  targetListLength: number,
  insertAfter = false,
): number {
  if (target.overIndex === null) {
    return targetListLength;
  }
  return target.overIndex + (insertAfter ? 1 : 0);
}
