import type { UniqueIdentifier } from '@dnd-kit/core';
import { describe, expect, it } from 'vitest';

import {
  makeAttraction,
  makeConnection,
  makeContent,
  makeDay,
} from '@/test-utils/fixtures';
import type { TripContent } from '@/types';

import { placeDraggedCard } from './placeDraggedCard';
import { planMove, type MovePlan } from './planMove';

/**
 * Day 10 holds 100, 101, 102 with a connection 100 -> 101; day 20 holds 200;
 * day 30 is empty; the unscheduled list holds 300, 301.
 */
function makeContentWithUnscheduled(): TripContent {
  return {
    ...makeContent([
      makeDay({
        id: 10,
        attractions: [
          makeAttraction({ id: 100 }),
          makeAttraction({ id: 101 }),
          makeAttraction({ id: 102 }),
        ],
        connections: [
          makeConnection({ id: 5, fromAttractionId: 100, toAttractionId: 101 }),
        ],
      }),
      makeDay({ id: 20, day: 2, attractions: [makeAttraction({ id: 200 })] }),
      makeDay({ id: 30, day: 3 }),
    ]),
    unscheduledAttractions: [
      makeAttraction({ id: 300 }),
      makeAttraction({ id: 301 }),
    ],
  };
}

describe('planMove', () => {
  const tests: Array<{
    name: string;
    activeId: UniqueIdentifier;
    overId: UniqueIdentifier;
    expected: MovePlan | null;
  }> = [
    {
      name: 'counts a connection broken by reordering within a day',
      activeId: 102,
      overId: 101,
      expected: {
        type: 'reorder',
        dayId: 10,
        orderedIds: [100, 102, 101],
        brokenConnections: 1,
      },
    },
    {
      name: 'reorders within a day keeping connections adjacent',
      activeId: 102,
      overId: 100,
      expected: {
        type: 'reorder',
        dayId: 10,
        orderedIds: [102, 100, 101],
        brokenConnections: 0,
      },
    },
    {
      name: 'reorders within the unscheduled list',
      activeId: 301,
      overId: 300,
      expected: {
        type: 'reorder',
        dayId: null,
        orderedIds: [301, 300],
        brokenConnections: 0,
      },
    },
    {
      name: 'does nothing when dropped over itself',
      activeId: 101,
      overId: 101,
      expected: null,
    },
    {
      name: 'does nothing when dropped on its own list',
      activeId: 101,
      overId: 'day-0',
      expected: null,
    },
    {
      name: 'does nothing when dropped on its own unscheduled panel',
      activeId: 300,
      overId: 'unscheduled',
      expected: null,
    },
    {
      name: 'moves across days before the card it was dropped over',
      activeId: 200,
      overId: 101,
      expected: {
        type: 'move',
        attractionId: 200,
        targetDayId: 10,
        targetIndex: 1,
        brokenConnections: 1,
      },
    },
    {
      name: 'moves an attraction without connections to an empty day',
      activeId: 200,
      overId: 'day-2',
      expected: {
        type: 'move',
        attractionId: 200,
        targetDayId: 30,
        targetIndex: 0,
        brokenConnections: 0,
      },
    },
    {
      name: 'counts connections broken by leaving the source day',
      activeId: 101,
      overId: 'day-1',
      expected: {
        type: 'move',
        attractionId: 101,
        targetDayId: 20,
        targetIndex: 1,
        brokenConnections: 1,
      },
    },
    {
      name: 'appends to a day when dropped on its tab',
      activeId: 300,
      overId: 'day-tab-0',
      expected: {
        type: 'move',
        attractionId: 300,
        targetDayId: 10,
        targetIndex: 3,
        brokenConnections: 0,
      },
    },
    {
      name: 'moves from a day to the end of the unscheduled list',
      activeId: 200,
      overId: 'unscheduled',
      expected: {
        type: 'move',
        attractionId: 200,
        targetDayId: null,
        targetIndex: 2,
        brokenConnections: 0,
      },
    },
    {
      name: 'moves from a day to the end of the unscheduled list when dropped on the drawer tab',
      activeId: 200,
      overId: 'unscheduled-tab',
      expected: {
        type: 'move',
        attractionId: 200,
        targetDayId: null,
        targetIndex: 2,
        brokenConnections: 0,
      },
    },
    {
      name: 'moves from a day before an unscheduled card and counts broken connections',
      activeId: 100,
      overId: 301,
      expected: {
        type: 'move',
        attractionId: 100,
        targetDayId: null,
        targetIndex: 1,
        brokenConnections: 1,
      },
    },
    {
      name: 'moves from the unscheduled list before a card of a day',
      activeId: 301,
      overId: 200,
      expected: {
        type: 'move',
        attractionId: 301,
        targetDayId: 20,
        targetIndex: 0,
        brokenConnections: 0,
      },
    },
    {
      name: 'inserting between connected attractions breaks the connection',
      activeId: 300,
      overId: 101,
      expected: {
        type: 'move',
        attractionId: 300,
        targetDayId: 10,
        targetIndex: 1,
        brokenConnections: 1,
      },
    },
    {
      name: 'returns null for an unknown dragged attraction',
      activeId: 999,
      overId: 'day-0',
      expected: null,
    },
    {
      name: 'returns null for an unknown drop target',
      activeId: 100,
      overId: 999,
      expected: null,
    },
  ];

  it.each(tests)('$name', ({ activeId, overId, expected }) => {
    const content = makeContentWithUnscheduled();
    const dropped = placeDraggedCard(content, activeId, overId);

    expect(planMove(content, dropped, activeId)).toEqual(expected);
  });
});
