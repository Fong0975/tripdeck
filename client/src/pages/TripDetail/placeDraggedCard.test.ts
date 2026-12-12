import type { UniqueIdentifier } from '@dnd-kit/core';
import { describe, expect, it } from 'vitest';

import { makeAttraction, makeContent, makeDay } from '@/test-utils/fixtures';
import type { TripContent } from '@/types';

import { placeDraggedCard } from './placeDraggedCard';

/** Day 0 holds 100, 101; day 1 is empty; the unscheduled list holds 300. */
function makeContentWithUnscheduled(): TripContent {
  return {
    ...makeContent([
      makeDay({
        id: 10,
        attractions: [makeAttraction({ id: 100 }), makeAttraction({ id: 101 })],
      }),
      makeDay({ id: 20, day: 2 }),
    ]),
    unscheduledAttractions: [makeAttraction({ id: 300 })],
  };
}

/** Card ids of every day followed by those of the unscheduled list. */
function cardIds(content: TripContent): number[][] {
  return [
    ...content.days.map(day => day.attractions),
    content.unscheduledAttractions,
  ].map(cards => cards.map(card => card.id));
}

describe('placeDraggedCard', () => {
  it.each<{
    name: string;
    activeId: UniqueIdentifier;
    overId: UniqueIdentifier;
    insertAfter?: boolean;
    expected: number[][];
  }>([
    {
      name: 'reorders within a list',
      activeId: 101,
      overId: 100,
      expected: [[101, 100], [], [300]],
    },
    {
      name: 'inserts before the card of another list',
      activeId: 300,
      overId: 101,
      expected: [[100, 300, 101], [], []],
    },
    {
      name: 'inserts after the card of another list',
      activeId: 300,
      overId: 101,
      insertAfter: true,
      expected: [[100, 101, 300], [], []],
    },
    {
      name: 'appends when over another list itself',
      activeId: 100,
      overId: 'unscheduled',
      expected: [[101], [], [300, 100]],
    },
    {
      name: 'fills an empty day',
      activeId: 300,
      overId: 'day-1',
      expected: [[100, 101], [300], []],
    },
  ])('$name', ({ activeId, overId, insertAfter, expected }) => {
    const content = makeContentWithUnscheduled();

    const result = placeDraggedCard(content, activeId, overId, insertAfter);

    expect(cardIds(result)).toEqual(expected);
    expect(cardIds(content)).toEqual([[100, 101], [], [300]]);
  });

  it.each<{ name: string; activeId: number; overId: UniqueIdentifier }>([
    { name: 'over itself', activeId: 100, overId: 100 },
    { name: 'over its own list', activeId: 100, overId: 'day-0' },
    { name: 'over an unknown target', activeId: 100, overId: 999 },
    { name: 'with an unknown card', activeId: 999, overId: 'day-0' },
  ])('returns the same content $name', ({ activeId, overId }) => {
    const content = makeContentWithUnscheduled();

    expect(placeDraggedCard(content, activeId, overId)).toBe(content);
  });
});

describe('placeDraggedCard across category groups', () => {
  const content: TripContent = {
    ...makeContent([
      makeDay({
        id: 10,
        attractions: [
          makeAttraction({ id: 100, categoryId: 1 }),
          makeAttraction({ id: 101, categoryId: 2 }),
        ],
      }),
    ]),
    unscheduledAttractions: [
      makeAttraction({ id: 300, categoryId: 1 }),
      makeAttraction({ id: 301, categoryId: 2 }),
      makeAttraction({ id: 302, categoryId: 1 }),
    ],
  };

  it.each([
    {
      name: 'ignores another unscheduled group',
      activeId: 300,
      overId: 301,
      expected: [
        [100, 101],
        [300, 301, 302],
      ],
    },
    {
      name: 'reorders within an unscheduled group',
      activeId: 302,
      overId: 300,
      expected: [
        [100, 101],
        [302, 300, 301],
      ],
    },
    {
      name: 'reorders a day regardless of category',
      activeId: 101,
      overId: 100,
      expected: [
        [101, 100],
        [300, 301, 302],
      ],
    },
  ])('$name', ({ activeId, overId, expected }) => {
    const result = placeDraggedCard(content, activeId, overId);

    expect(cardIds(result)).toEqual(expected);
  });
});
