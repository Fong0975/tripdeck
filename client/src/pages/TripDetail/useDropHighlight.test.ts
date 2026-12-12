import type { DragOverEvent } from '@dnd-kit/core';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { dropTargetOf, useDropHighlight } from './useDropHighlight';

const LISTS = { unscheduledIds: [7, 8], dayIndex: 1, dayIds: [3, 4] };

const dragOver = (activeId: number, overId?: string | number) =>
  ({
    active: { id: activeId },
    over: overId === undefined ? null : { id: overId },
  }) as unknown as DragOverEvent;

describe('dropTargetOf', () => {
  it.each([
    {
      name: 'the unscheduled panel',
      overId: 'unscheduled',
      expected: 'unscheduled',
    },
    {
      name: 'the unscheduled tab',
      overId: 'unscheduled-tab',
      expected: 'unscheduled',
    },
    { name: 'an unscheduled card', overId: 7, expected: 'unscheduled' },
    { name: 'the shown day list', overId: 'day-1', expected: 'day' },
    { name: 'a card of the shown day', overId: 3, expected: 'day' },
    { name: 'another day list', overId: 'day-0', expected: null },
    { name: 'a day tab', overId: 'day-tab-1', expected: null },
    { name: 'an unknown card', overId: 99, expected: null },
    { name: 'nothing', overId: undefined, expected: null },
  ])('is $expected over $name', ({ overId, expected }) => {
    expect(dropTargetOf(overId, LISTS)).toBe(expected);
  });
});

describe('useDropHighlight', () => {
  it.each([
    {
      name: 'a day card over the unscheduled panel',
      active: 3,
      over: 'unscheduled',
      expected: 'unscheduled',
    },
    {
      name: 'a day card over the unscheduled tab',
      active: 3,
      over: 'unscheduled-tab',
      expected: 'unscheduled',
    },
    {
      name: 'an unscheduled card over the day list',
      active: 7,
      over: 'day-1',
      expected: 'day',
    },
    {
      name: 'an unscheduled card over a day card',
      active: 7,
      over: 3,
      expected: 'day',
    },
    {
      name: 'a day card over its own list',
      active: 3,
      over: 'day-1',
      expected: null,
    },
    { name: 'a day card over a sibling', active: 3, over: 4, expected: null },
    {
      name: 'an unscheduled card over its own panel',
      active: 7,
      over: 'unscheduled',
      expected: null,
    },
    { name: 'a card over nothing', active: 3, over: undefined, expected: null },
  ])('frames $expected for $name', ({ active, over, expected }) => {
    const { result } = renderHook(() => useDropHighlight(LISTS));

    act(() => result.current.onDragOver(dragOver(active, over)));

    expect(result.current.highlight).toBe(expected);
  });

  it.each([
    { name: 'keeps framing', clears: false, expected: 'day' },
    {
      name: 'forgets the origin and stops framing',
      clears: true,
      expected: null,
    },
  ])(
    '$name the list a dragged card joined, clearing=$clears',
    ({ clears, expected }) => {
      const { result, rerender } = renderHook(
        lists => useDropHighlight(lists),
        { initialProps: LISTS },
      );
      act(() => result.current.onDragOver(dragOver(7, 'day-1')));

      rerender({ unscheduledIds: [8], dayIndex: 1, dayIds: [3, 4, 7] });
      if (clears) {
        act(() => result.current.clear());
      }
      act(() => result.current.onDragOver(dragOver(7, 7)));

      expect(result.current.highlight).toBe(expected);
    },
  );

  it('clears the highlight', () => {
    const { result } = renderHook(() => useDropHighlight(LISTS));
    act(() => result.current.onDragOver(dragOver(3, 'unscheduled')));
    expect(result.current.highlight).toBe('unscheduled');

    act(() => result.current.clear());

    expect(result.current.highlight).toBeNull();
  });
});
