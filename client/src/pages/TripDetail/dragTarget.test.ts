import type { UniqueIdentifier } from '@dnd-kit/core';
import { describe, expect, it } from 'vitest';

import { makeContent, makeDay } from '@/test-utils/fixtures';

import {
  crossListInsertIndex,
  isSameList,
  readList,
  resolveDropTarget,
  type DropTarget,
  type ListRef,
} from './dragTarget';

/** Day 0 holds 100, 101; day 1 holds 200; day 2 is empty. */
const days = [
  { attractions: [{ id: 100 }, { id: 101 }] },
  { attractions: [{ id: 200 }] },
  { attractions: [] },
];

/** The unscheduled list holds 300, 301. */
const unscheduled = [{ id: 300 }, { id: 301 }];

const day = (dayIndex: number): ListRef => ({ kind: 'day', dayIndex });
const pool: ListRef = { kind: 'unscheduled' };

describe('resolveDropTarget', () => {
  const tests: Array<{
    name: string;
    activeId: UniqueIdentifier;
    overId: UniqueIdentifier;
    expected: DropTarget | null;
  }> = [
    {
      name: 'over an attraction in the same day',
      activeId: 100,
      overId: 101,
      expected: {
        source: day(0),
        sourceIndex: 0,
        target: day(0),
        overIndex: 1,
      },
    },
    {
      name: 'over an attraction in another day',
      activeId: 101,
      overId: 200,
      expected: {
        source: day(0),
        sourceIndex: 1,
        target: day(1),
        overIndex: 0,
      },
    },
    {
      name: 'on a day list',
      activeId: 200,
      overId: 'day-2',
      expected: {
        source: day(1),
        sourceIndex: 0,
        target: day(2),
        overIndex: null,
      },
    },
    {
      name: 'on a day tab',
      activeId: 300,
      overId: 'day-tab-1',
      expected: {
        source: pool,
        sourceIndex: 0,
        target: day(1),
        overIndex: null,
      },
    },
    {
      name: 'on a day list index past the last day',
      activeId: 100,
      overId: 'day-3',
      expected: null,
    },
    {
      name: 'on a day tab index past the last day',
      activeId: 100,
      overId: 'day-tab-3',
      expected: null,
    },
    {
      name: 'over an unscheduled attraction from a day',
      activeId: 101,
      overId: 301,
      expected: {
        source: day(0),
        sourceIndex: 1,
        target: pool,
        overIndex: 1,
      },
    },
    {
      name: 'over an attraction of a day from the unscheduled list',
      activeId: 301,
      overId: 100,
      expected: {
        source: pool,
        sourceIndex: 1,
        target: day(0),
        overIndex: 0,
      },
    },
    {
      name: 'over another unscheduled attraction',
      activeId: 300,
      overId: 301,
      expected: {
        source: pool,
        sourceIndex: 0,
        target: pool,
        overIndex: 1,
      },
    },
    {
      name: 'on the unscheduled panel',
      activeId: 200,
      overId: 'unscheduled',
      expected: {
        source: day(1),
        sourceIndex: 0,
        target: pool,
        overIndex: null,
      },
    },
    {
      name: 'on the collapsed unscheduled drawer tab',
      activeId: 200,
      overId: 'unscheduled-tab',
      expected: {
        source: day(1),
        sourceIndex: 0,
        target: pool,
        overIndex: null,
      },
    },
    {
      name: 'with an unknown active attraction',
      activeId: 999,
      overId: 101,
      expected: null,
    },
    {
      name: 'over an unknown attraction',
      activeId: 100,
      overId: 999,
      expected: null,
    },
    {
      name: 'over a string id that is not a droppable',
      activeId: 100,
      overId: 'day-x',
      expected: null,
    },
  ];

  it.each(tests)('resolves a drop $name', ({ activeId, overId, expected }) => {
    expect(resolveDropTarget(days, unscheduled, activeId, overId)).toEqual(
      expected,
    );
  });
});

describe('readList', () => {
  const content = makeContent([makeDay({ id: 10 })]);

  it.each([
    { name: 'a day', ref: day(0), expected: 10 },
    { name: 'the unscheduled list', ref: pool, expected: null },
  ])('reports the day id of $name', ({ ref, expected }) => {
    expect(readList(content, ref).dayId).toBe(expected);
  });
});

describe('isSameList', () => {
  it.each([
    { name: 'the same day', a: day(1), b: day(1), expected: true },
    { name: 'different days', a: day(0), b: day(1), expected: false },
    { name: 'both unscheduled', a: pool, b: pool, expected: true },
    {
      name: 'a day and the unscheduled list',
      a: day(0),
      b: pool,
      expected: false,
    },
    {
      name: 'the unscheduled list and a day',
      a: pool,
      b: day(0),
      expected: false,
    },
  ])('compares $name', ({ a, b, expected }) => {
    expect(isSameList(a, b)).toBe(expected);
  });
});

describe('crossListInsertIndex', () => {
  const base: DropTarget = {
    source: day(0),
    sourceIndex: 0,
    target: day(1),
    overIndex: null,
  };

  it.each([
    {
      name: 'uses the index of the attraction dropped over',
      target: { ...base, overIndex: 2 },
      expected: 2,
    },
    {
      name: 'uses the index 0 of the first attraction',
      target: { ...base, overIndex: 0 },
      expected: 0,
    },
    {
      name: 'appends when dropped on the list or a day tab',
      target: base,
      expected: 5,
    },
    {
      name: 'inserts after the attraction dropped over when asked to',
      target: { ...base, overIndex: 2 },
      insertAfter: true,
      expected: 3,
    },
    {
      name: 'still appends to the list when asked to insert after',
      target: base,
      insertAfter: true,
      expected: 5,
    },
  ])('$name', ({ target, insertAfter, expected }) => {
    expect(crossListInsertIndex(target, 5, insertAfter)).toBe(expected);
  });
});
