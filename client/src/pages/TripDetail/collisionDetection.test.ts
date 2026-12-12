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

  it.each([
    {
      name: 'only lists and cards under the pointer',
      pointer: [hit('day-0'), hit(101)],
    },
    {
      name: 'the unscheduled panel under the pointer',
      pointer: [hit('unscheduled')],
    },
    { name: 'nothing under the pointer', pointer: [] },
  ])('falls back to rect intersection for $name', ({ pointer }) => {
    dnd.pointerWithin.mockReturnValue(pointer);

    expect(tabFirstCollisionDetection(args)).toEqual([hit('rect-result')]);
    expect(dnd.rectIntersection).toHaveBeenCalledWith(args);
  });
});
