import { describe, expect, it } from 'vitest';

import {
  dayListDroppableId,
  dayTabDroppableId,
  dayTabIndex,
  isListDroppableId,
  isTabDroppableId,
  UNSCHEDULED_DROPPABLE_ID,
  UNSCHEDULED_TAB_DROPPABLE_ID,
} from './dndIds';

describe('dndIds', () => {
  it('uses distinct ids for the unscheduled panel and its tab', () => {
    expect(UNSCHEDULED_DROPPABLE_ID).toBe('unscheduled');
    expect(UNSCHEDULED_TAB_DROPPABLE_ID).toBe('unscheduled-tab');
  });

  it.each([
    {
      name: 'dayListDroppableId',
      fn: dayListDroppableId,
      index: 0,
      id: 'day-0',
    },
    {
      name: 'dayListDroppableId',
      fn: dayListDroppableId,
      index: 3,
      id: 'day-3',
    },
    {
      name: 'dayTabDroppableId',
      fn: dayTabDroppableId,
      index: 0,
      id: 'day-tab-0',
    },
    {
      name: 'dayTabDroppableId',
      fn: dayTabDroppableId,
      index: 3,
      id: 'day-tab-3',
    },
  ])('$name($index) is $id', ({ fn, index, id }) => {
    expect(fn(index)).toBe(id);
  });

  it.each([
    { id: 'day-tab-0', expected: 0 },
    { id: 'day-tab-12', expected: 12 },
    { id: 'day-0', expected: null },
    { id: 'unscheduled-tab', expected: null },
    { id: 100, expected: null },
  ])('dayTabIndex($id) is $expected', ({ id, expected }) => {
    expect(dayTabIndex(id)).toBe(expected);
  });

  it.each([
    { id: 'unscheduled-tab', expected: true },
    { id: 'day-tab-0', expected: true },
    { id: 'day-tab-12', expected: true },
    { id: 'unscheduled', expected: false },
    { id: 'day-0', expected: false },
    { id: 'tab', expected: false },
    { id: 100, expected: false },
  ])('isTabDroppableId($id) is $expected', ({ id, expected }) => {
    expect(isTabDroppableId(id)).toBe(expected);
  });

  it.each([
    { id: 'unscheduled', expected: true },
    { id: 'day-0', expected: true },
    { id: 'day-12', expected: true },
    { id: 'unscheduled-tab', expected: false },
    { id: 'day-tab-0', expected: false },
    { id: 'day-', expected: false },
    { id: 100, expected: false },
  ])('isListDroppableId($id) is $expected', ({ id, expected }) => {
    expect(isListDroppableId(id)).toBe(expected);
  });
});
