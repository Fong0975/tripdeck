import type { UniqueIdentifier } from '@dnd-kit/core';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HOVER_OPEN_DELAY_MS, useDragHoverOpen } from './useDragHoverOpen';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useDragHoverOpen', () => {
  const almost = HOVER_OPEN_DELAY_MS - 1;

  it.each<{
    name: string;
    /** Droppables dragged over, each held for the given time. */
    visits: [UniqueIdentifier | undefined, number][];
    opened: UniqueIdentifier[];
  }>([
    {
      name: 'opens a tab rested on',
      visits: [['day-tab-1', HOVER_OPEN_DELAY_MS]],
      opened: ['day-tab-1'],
    },
    {
      name: 'ignores a tab passed over',
      visits: [
        ['day-tab-1', almost],
        ['day-0', HOVER_OPEN_DELAY_MS],
      ],
      opened: [],
    },
    {
      name: 'restarts the wait on another tab',
      visits: [
        ['day-tab-1', almost],
        ['day-tab-2', HOVER_OPEN_DELAY_MS],
      ],
      opened: ['day-tab-2'],
    },
    {
      name: 'keeps waiting when reported over the same tab again',
      visits: [
        ['day-tab-1', almost],
        ['day-tab-1', 1],
      ],
      opened: ['day-tab-1'],
    },
    {
      name: 'opens again after leaving and coming back',
      visits: [
        ['unscheduled-tab', HOVER_OPEN_DELAY_MS],
        [undefined, 0],
        ['unscheduled-tab', HOVER_OPEN_DELAY_MS],
      ],
      opened: ['unscheduled-tab', 'unscheduled-tab'],
    },
  ])('$name', ({ visits, opened }) => {
    const onOpen = vi.fn();
    const { result } = renderHook(() => useDragHoverOpen(onOpen));

    for (const [overId, time] of visits) {
      act(() => result.current.hover(overId));
      act(() => vi.advanceTimersByTime(time));
    }

    expect(onOpen.mock.calls.map(([id]) => id)).toEqual(opened);
  });

  it.each(['cancel', 'unmount'])('does not open after %s', how => {
    const onOpen = vi.fn();
    const { result, unmount } = renderHook(() => useDragHoverOpen(onOpen));
    act(() => result.current.hover('day-tab-1'));

    act(() => (how === 'cancel' ? result.current.cancel() : unmount()));
    act(() => vi.advanceTimersByTime(HOVER_OPEN_DELAY_MS));

    expect(onOpen).not.toHaveBeenCalled();
  });
});
