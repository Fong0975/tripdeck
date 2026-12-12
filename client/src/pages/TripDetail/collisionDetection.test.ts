import type { CollisionDetection } from '@dnd-kit/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { tabFirstCollisionDetection } from './collisionDetection';

const dnd = vi.hoisted(() => ({
  pointerWithin: vi.fn(),
  rectIntersection: vi.fn(),
}));

vi.mock('@dnd-kit/core', () => ({
  pointerWithin: dnd.pointerWithin,
  rectIntersection: dnd.rectIntersection,
}));

type Args = Parameters<CollisionDetection>[0];

const args = {} as Args;
const hit = (id: string | number) => ({ id });

describe('tabFirstCollisionDetection', () => {
  beforeEach(() => {
    dnd.pointerWithin.mockReset();
    dnd.rectIntersection.mockReset();
    dnd.rectIntersection.mockReturnValue([hit('rect-result')]);
  });

  it.each([
    {
      name: 'a day tab under the pointer',
      pointer: [hit('day-tab-1'), hit('day-0')],
      expected: [hit('day-tab-1')],
    },
    {
      name: 'the unscheduled tab under the pointer',
      pointer: [hit('unscheduled-tab')],
      expected: [hit('unscheduled-tab')],
    },
    {
      name: 'both kinds of tab under the pointer, keeping only the tabs',
      pointer: [hit(101), hit('day-tab-0'), hit('unscheduled-tab')],
      expected: [hit('day-tab-0'), hit('unscheduled-tab')],
    },
  ])('returns only the tabs for $name', ({ pointer, expected }) => {
    dnd.pointerWithin.mockReturnValue(pointer);

    expect(tabFirstCollisionDetection(args)).toEqual(expected);
    expect(dnd.rectIntersection).not.toHaveBeenCalled();
  });

  it.each([{ name: 'nothing under the pointer', pointer: [] }])(
    'falls back to rect intersection for $name',
    ({ pointer }) => {
      dnd.pointerWithin.mockReturnValue(pointer);

      expect(tabFirstCollisionDetection(args)).toEqual([hit('rect-result')]);
      expect(dnd.rectIntersection).toHaveBeenCalledWith(args);
    },
  );

  const rect = (left: number, top: number, right: number, bottom: number) => ({
    left,
    top,
    right,
    bottom,
    width: right - left,
    height: bottom - top,
  });
  const withRects = {
    droppableRects: new Map<string | number, ReturnType<typeof rect>>([
      ['unscheduled', rect(0, 0, 300, 800)],
      [5, rect(10, 10, 290, 60)],
      ['day-0', rect(0, 0, 900, 800)],
      [3, rect(100, 100, 800, 160)],
      [9, rect(1000, 0, 1100, 50)],
    ]),
  } as unknown as Args;

  it.each([
    {
      name: 'the panel and the cards inside it, dropping the day list beneath',
      pointer: [hit(5), hit('day-0'), hit('unscheduled')],
      expected: [hit(5), hit('unscheduled')],
    },
    {
      name: 'only the panel when the pointer is in a gap between cards',
      pointer: [hit('unscheduled'), hit('day-0')],
      expected: [hit('unscheduled')],
    },
    {
      name: 'the day list and its cards when the pointer is over the day',
      pointer: [hit(3), hit('day-0')],
      expected: [hit(3), hit('day-0')],
    },
    {
      name: 'only the day list in an empty part of it',
      pointer: [hit('day-0')],
      expected: [hit('day-0')],
    },
    {
      name: 'cards outside the list dropped even when under the pointer',
      pointer: [hit('day-0'), hit(9)],
      expected: [hit('day-0')],
    },
  ])('keeps $name', ({ pointer, expected }) => {
    dnd.pointerWithin.mockReturnValue(pointer);

    expect(tabFirstCollisionDetection(withRects)).toEqual(expected);
    expect(dnd.rectIntersection).not.toHaveBeenCalled();
  });
});
