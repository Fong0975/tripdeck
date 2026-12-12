import type {
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
} from '@dnd-kit/core';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@/components/ui/toast';
import {
  makeAttraction,
  makeConnection,
  makeContent,
  makeDay,
} from '@/test-utils/fixtures';
import type { TripContent } from '@/types';
import { moveAttraction, reorderAttractions } from '@/utils/storage';

import { useDragAndDrop } from './useDragAndDrop';

vi.mock('@/utils/storage');

vi.mock('@/components/ui/toast');

beforeEach(() => {
  vi.mocked(moveAttraction).mockResolvedValue(undefined);
  vi.mocked(reorderAttractions).mockResolvedValue(undefined);
});

/** Day 10 holds attractions 100 'A' and 101 'B'; day 20 holds 200 'C'. */
function makeTwoDayContent(): TripContent {
  return makeContent([
    makeDay({
      id: 10,
      attractions: [
        makeAttraction({ id: 100, name: 'A' }),
        makeAttraction({ id: 101, name: 'B' }),
      ],
    }),
    makeDay({
      id: 20,
      day: 2,
      date: '2026-01-02',
      attractions: [makeAttraction({ id: 200, name: 'C' })],
    }),
  ]);
}

/** Day 10 has an existing connection between attractions 100 and 101. */
function makeContentWithConnection(): TripContent {
  return makeContent([
    makeDay({
      id: 10,
      attractions: [
        makeAttraction({ id: 100, name: 'A' }),
        makeAttraction({ id: 101, name: 'B' }),
        makeAttraction({ id: 102, name: 'C' }),
      ],
      connections: [
        makeConnection({ id: 5, fromAttractionId: 100, toAttractionId: 101 }),
      ],
    }),
    makeDay({
      id: 20,
      day: 2,
      date: '2026-01-02',
      attractions: [makeAttraction({ id: 200, name: 'D' })],
    }),
  ]);
}

/** Two-day content plus unscheduled attractions 300 'U1' and 301 'U2'. */
function makeContentWithUnscheduled(): TripContent {
  return {
    ...makeTwoDayContent(),
    unscheduledAttractions: [
      makeAttraction({ id: 300, name: 'U1' }),
      makeAttraction({ id: 301, name: 'U2' }),
    ],
  };
}

function makeDragEndEvent(
  activeId: number,
  overId: number | string | null,
): DragEndEvent {
  return {
    active: { id: activeId },
    over: overId === null ? null : { id: overId },
  } as unknown as DragEndEvent;
}

// `handleDragEnd` is exercised directly with hand-built events instead of
// simulated pointer gestures — dnd-kit relies on DOM measurement APIs
// (getBoundingClientRect) that jsdom cannot compute, so a real drag would not
// be representative. See the plan's "明確排除範圍".
describe('useDragAndDrop', () => {
  describe('handleDragEnd', () => {
    it.each([
      {
        description: 'there is no drop target',
        tripId: 1,
        hasContent: true,
        activeId: 100,
        overId: null,
      },
      {
        description: 'tripId is missing',
        tripId: null,
        hasContent: true,
        activeId: 100,
        overId: 101,
      },
      {
        description: 'content has not loaded yet',
        tripId: 1,
        hasContent: false,
        activeId: 100,
        overId: 101,
      },
      {
        description: 'the active attraction is not found in any day',
        tripId: 1,
        hasContent: true,
        activeId: 9999,
        overId: 101,
      },
      {
        description: 'the drop target is not a day or attraction id',
        tripId: 1,
        hasContent: true,
        activeId: 100,
        overId: 9999,
      },
      {
        description: 'dropped on itself (no positional change)',
        tripId: 1,
        hasContent: true,
        activeId: 100,
        overId: 100,
      },
      {
        description: "dropped onto its own day's droppable background",
        tripId: 1,
        hasContent: true,
        activeId: 100,
        overId: 'day-0',
      },
    ])(
      'does nothing when $description',
      async ({ tripId, hasContent, activeId, overId }) => {
        const onReload = vi.fn();
        const content = hasContent ? makeTwoDayContent() : null;
        const { result } = renderHook(() =>
          useDragAndDrop(tripId, content, onReload),
        );

        await act(async () => {
          result.current.handleDragEnd(makeDragEndEvent(activeId, overId));
          await Promise.resolve();
        });

        expect(reorderAttractions).not.toHaveBeenCalled();
        expect(moveAttraction).not.toHaveBeenCalled();
        expect(onReload).not.toHaveBeenCalled();
      },
    );

    it('reorders attractions within the same day and reloads', async () => {
      const onReload = vi.fn();
      const { result } = renderHook(() =>
        useDragAndDrop(1, makeTwoDayContent(), onReload),
      );

      act(() => {
        result.current.handleDragEnd(makeDragEndEvent(100, 101));
      });

      await vi.waitFor(() => {
        expect(onReload).toHaveBeenCalled();
      });
      expect(reorderAttractions).toHaveBeenCalledWith(1, 10, [101, 100]);
    });

    it('shows an error toast and does not reload when reordering fails', async () => {
      vi.mocked(reorderAttractions).mockRejectedValueOnce(
        new Error('network error'),
      );
      const onReload = vi.fn();
      const { result } = renderHook(() =>
        useDragAndDrop(1, makeTwoDayContent(), onReload),
      );

      act(() => {
        result.current.handleDragEnd(makeDragEndEvent(100, 101));
      });

      await vi.waitFor(() => {
        expect(showToast).toHaveBeenCalledWith(
          'error',
          '調整景點順序失敗，請稍後再試',
        );
      });
      expect(onReload).not.toHaveBeenCalled();
    });

    it.each([
      {
        description: 'over an attraction in another day, at its index',
        overId: 200 as number | string,
        expectedIndex: 0,
      },
      {
        description: "on another day's column, at the end",
        overId: 'day-1',
        expectedIndex: 1,
      },
    ])(
      'moves an attraction dropped $description and reloads',
      async ({ overId, expectedIndex }) => {
        const onReload = vi.fn();
        const { result } = renderHook(() =>
          useDragAndDrop(1, makeTwoDayContent(), onReload),
        );

        act(() => {
          result.current.handleDragEnd(makeDragEndEvent(100, overId));
        });

        await vi.waitFor(() => {
          expect(onReload).toHaveBeenCalled();
        });
        expect(moveAttraction).toHaveBeenCalledWith(1, 100, 20, expectedIndex);
        expect(showToast).not.toHaveBeenCalled();
      },
    );

    it('shows an error toast and still reloads when moving fails', async () => {
      vi.mocked(moveAttraction).mockRejectedValueOnce(
        new Error('network error'),
      );
      const onReload = vi.fn();
      const { result } = renderHook(() =>
        useDragAndDrop(1, makeTwoDayContent(), onReload),
      );

      act(() => {
        result.current.handleDragEnd(makeDragEndEvent(100, 200));
      });

      await vi.waitFor(() => {
        expect(onReload).toHaveBeenCalled();
      });
      expect(showToast).toHaveBeenCalledWith(
        'error',
        '移動景點失敗，請稍後再試',
      );
    });

    describe('when the move would break an existing connection', () => {
      it('holds off on reordering and shows the move confirm dialog', async () => {
        const onReload = vi.fn();
        const { result } = renderHook(() =>
          useDragAndDrop(1, makeContentWithConnection(), onReload),
        );

        // Moving 100 past 102 breaks the 100->101 connection's adjacency.
        act(() => {
          result.current.handleDragEnd(makeDragEndEvent(100, 102));
        });

        expect(reorderAttractions).not.toHaveBeenCalled();
        expect(onReload).not.toHaveBeenCalled();
        expect(result.current.showMoveConfirm).toBe(true);
      });

      it('reorders and reloads once the user calls confirmMove', async () => {
        const onReload = vi.fn();
        const { result } = renderHook(() =>
          useDragAndDrop(1, makeContentWithConnection(), onReload),
        );

        act(() => {
          result.current.handleDragEnd(makeDragEndEvent(100, 102));
        });
        act(() => {
          result.current.confirmMove();
        });

        await vi.waitFor(() => {
          expect(onReload).toHaveBeenCalled();
        });
        expect(reorderAttractions).toHaveBeenCalledWith(1, 10, [101, 102, 100]);
        expect(result.current.showMoveConfirm).toBe(false);
      });

      it('does nothing and hides the dialog when the user calls cancelMove', () => {
        const onReload = vi.fn();
        const { result } = renderHook(() =>
          useDragAndDrop(1, makeContentWithConnection(), onReload),
        );

        act(() => {
          result.current.handleDragEnd(makeDragEndEvent(100, 102));
        });
        act(() => {
          result.current.cancelMove();
        });

        expect(reorderAttractions).not.toHaveBeenCalled();
        expect(onReload).not.toHaveBeenCalled();
        expect(result.current.showMoveConfirm).toBe(false);
      });

      it('moves a card to another day without a dialog when it has no connection', () => {
        const onReload = vi.fn();
        const { result } = renderHook(() =>
          useDragAndDrop(1, makeContentWithConnection(), onReload),
        );

        // Attraction 102 has no connection, so moving it across days is not gated.
        act(() => {
          result.current.handleDragEnd(makeDragEndEvent(102, 200));
        });

        expect(moveAttraction).toHaveBeenCalledWith(1, 102, 20, 0);
        expect(result.current.showMoveConfirm).toBe(false);
      });

      it.each([
        {
          description: 'between two connected attractions',
          overId: 101 as number | string,
          expectedDialog: true,
          expectedIndex: 1,
        },
        {
          description: 'before a connected pair',
          overId: 100,
          expectedDialog: false,
          expectedIndex: 0,
        },
        {
          description: 'after a connected pair, on the day column',
          overId: 'day-0',
          expectedDialog: false,
          expectedIndex: 3,
        },
      ])(
        'gates a drop into another day $description on the target day connection',
        ({ overId, expectedDialog, expectedIndex }) => {
          const { result } = renderHook(() =>
            useDragAndDrop(1, makeContentWithConnection(), vi.fn()),
          );

          // Day 20's attraction 200 has no connection of its own; day 10 holds
          // the 100 -> 101 connection.
          act(() => {
            result.current.handleDragEnd(makeDragEndEvent(200, overId));
          });

          expect(result.current.showMoveConfirm).toBe(expectedDialog);
          if (expectedDialog) {
            expect(moveAttraction).not.toHaveBeenCalled();
          } else {
            expect(moveAttraction).toHaveBeenCalledWith(
              1,
              200,
              10,
              expectedIndex,
            );
          }
        },
      );

      it('shows the dialog before moving a card with a connection to another day', async () => {
        const onReload = vi.fn();
        const { result } = renderHook(() =>
          useDragAndDrop(1, makeContentWithConnection(), onReload),
        );

        act(() => {
          result.current.handleDragEnd(makeDragEndEvent(100, 200));
        });

        expect(moveAttraction).not.toHaveBeenCalled();
        expect(result.current.showMoveConfirm).toBe(true);

        act(() => {
          result.current.confirmMove();
        });

        await vi.waitFor(() => {
          expect(onReload).toHaveBeenCalled();
        });
        expect(moveAttraction).toHaveBeenCalledWith(1, 100, 20, 0);
        expect(result.current.showMoveConfirm).toBe(false);
      });
    });

    it('reorders without a dialog when the move keeps the connection adjacent', async () => {
      const onReload = vi.fn();
      const { result } = renderHook(() =>
        useDragAndDrop(1, makeContentWithConnection(), onReload),
      );

      // Moving 102 to the front still leaves 100 and 101 next to each other.
      act(() => {
        result.current.handleDragEnd(makeDragEndEvent(102, 100));
      });

      await vi.waitFor(() => {
        expect(onReload).toHaveBeenCalled();
      });
      expect(reorderAttractions).toHaveBeenCalledWith(1, 10, [102, 100, 101]);
      expect(result.current.showMoveConfirm).toBe(false);
    });

    describe('with unscheduled attractions', () => {
      it('reorders the unscheduled list with a null day id and reloads', async () => {
        const onReload = vi.fn();
        const { result } = renderHook(() =>
          useDragAndDrop(1, makeContentWithUnscheduled(), onReload),
        );

        act(() => {
          result.current.handleDragEnd(makeDragEndEvent(300, 301));
        });

        await vi.waitFor(() => {
          expect(onReload).toHaveBeenCalled();
        });
        expect(reorderAttractions).toHaveBeenCalledWith(1, null, [301, 300]);
        expect(moveAttraction).not.toHaveBeenCalled();
      });

      it.each([
        {
          description: 'a day tab, appended to the day',
          activeId: 300,
          overId: 'day-tab-1' as number | string,
          expected: [1, 300, 20, 1],
        },
        {
          description: "an attraction of a day, at that attraction's index",
          activeId: 301,
          overId: 101,
          expected: [1, 301, 10, 1],
        },
        {
          description: 'the unscheduled panel from a day, appended',
          activeId: 200,
          overId: 'unscheduled',
          expected: [1, 200, null, 2],
        },
        {
          description: 'an unscheduled card from a day, at its index',
          activeId: 200,
          overId: 300,
          expected: [1, 200, null, 0],
        },
      ])(
        'moves an attraction dropped on $description and reloads',
        async ({ activeId, overId, expected }) => {
          const onReload = vi.fn();
          const { result } = renderHook(() =>
            useDragAndDrop(1, makeContentWithUnscheduled(), onReload),
          );

          act(() => {
            result.current.handleDragEnd(makeDragEndEvent(activeId, overId));
          });

          await vi.waitFor(() => {
            expect(onReload).toHaveBeenCalled();
          });
          expect(moveAttraction).toHaveBeenCalledWith(...expected);
          expect(reorderAttractions).not.toHaveBeenCalled();
        },
      );

      it('asks for confirmation before sending a connected card back to the unscheduled list', async () => {
        const onReload = vi.fn();
        const { result } = renderHook(() => ({
          dnd: useDragAndDrop(
            1,
            {
              ...makeContentWithConnection(),
              unscheduledAttractions: [makeAttraction({ id: 300 })],
            },
            onReload,
          ),
        }));

        act(() => {
          result.current.dnd.handleDragEnd(
            makeDragEndEvent(100, 'unscheduled'),
          );
        });

        expect(moveAttraction).not.toHaveBeenCalled();
        expect(result.current.dnd.showMoveConfirm).toBe(true);

        act(() => {
          result.current.dnd.confirmMove();
        });

        await vi.waitFor(() => {
          expect(onReload).toHaveBeenCalled();
        });
        expect(moveAttraction).toHaveBeenCalledWith(1, 100, null, 1);
      });
    });

    it('clears the active attraction id', () => {
      const { result } = renderHook(() =>
        useDragAndDrop(1, makeTwoDayContent(), vi.fn()),
      );

      act(() => {
        result.current.handleDragStart({
          active: { id: 100 },
        } as unknown as DragStartEvent);
      });
      act(() => {
        result.current.handleDragEnd(makeDragEndEvent(100, null));
      });

      expect(result.current.activeAttractionId).toBeNull();
    });
  });

  it('handleDragStart sets the active attraction id', () => {
    const { result } = renderHook(() =>
      useDragAndDrop(1, makeTwoDayContent(), vi.fn()),
    );

    act(() => {
      result.current.handleDragStart({
        active: { id: 100 },
      } as unknown as DragStartEvent);
    });

    expect(result.current.activeAttractionId).toBe(100);
  });

  describe('while dragging', () => {
    /** Card ids of every day followed by those of the unscheduled list. */
    const boardIds = (board: TripContent | null) =>
      board &&
      [
        ...board.days.map(day => day.attractions),
        board.unscheduledAttractions,
      ].map(cards => cards.map(card => card.id));

    const untouched = [[100, 101], [200], [300, 301]];

    /** Picks up card 300 and drags it over `overId`. */
    function dragCard(overId: number | string, onReload = vi.fn()) {
      const content = makeContentWithUnscheduled();
      const { result } = renderHook(() => useDragAndDrop(1, content, onReload));
      act(() => {
        result.current.handleDragStart({
          active: { id: 300 },
        } as unknown as DragStartEvent);
      });
      act(() => {
        result.current.handleDragOver({
          active: { id: 300 },
          over: { id: overId },
        } as unknown as DragOverEvent);
      });
      return result;
    }

    it.each([
      {
        name: 'a card of another list',
        overId: 101 as number | string,
        expected: [[100, 300, 101], [200], [301]],
      },
      {
        name: 'another list',
        overId: 'day-0',
        expected: [[100, 101, 300], [200], [301]],
      },
      { name: 'a day tab', overId: 'day-tab-0', expected: untouched },
      { name: 'its own list', overId: 301, expected: untouched },
    ])('previews the card over $name', ({ overId, expected }) => {
      const result = dragCard(overId);

      expect(boardIds(result.current.boardContent)).toEqual(expected);
    });

    it('moves to the position chosen after joining the day', async () => {
      const onReload = vi.fn();
      const result = dragCard('day-0', onReload);

      act(() => {
        result.current.handleDragEnd(makeDragEndEvent(300, 100));
      });

      expect(boardIds(result.current.boardContent)).toEqual([
        [300, 100, 101],
        [200],
        [301],
      ]);
      await vi.waitFor(() => {
        expect(boardIds(result.current.boardContent)).toEqual(untouched);
      });
      expect(moveAttraction).toHaveBeenCalledWith(1, 300, 10, 0);
      expect(onReload).toHaveBeenCalled();
    });

    it.each([
      {
        name: 'the drag is cancelled',
        finish: (dnd: ReturnType<typeof useDragAndDrop>) =>
          dnd.handleDragCancel(),
      },
      {
        name: 'the card is dropped outside every list',
        finish: (dnd: ReturnType<typeof useDragAndDrop>) =>
          dnd.handleDragEnd(makeDragEndEvent(300, null)),
      },
    ])('restores the board when $name', ({ finish }) => {
      const result = dragCard('day-0');

      act(() => finish(result.current));

      expect(boardIds(result.current.boardContent)).toEqual(untouched);
      expect(result.current.activeAttractionId).toBeNull();
    });
  });

  describe('getActiveAttraction', () => {
    it.each([
      {
        description: 'no attraction is currently being dragged',
        setActive: false,
        activeId: undefined,
        expectedName: undefined,
      },
      {
        description: 'the active id is not present in content',
        setActive: true,
        activeId: 9999,
        expectedName: undefined,
      },
      {
        description: 'the active id is present in content',
        setActive: true,
        activeId: 200,
        expectedName: 'C',
      },
      {
        description: 'the active id is an unscheduled attraction',
        setActive: true,
        activeId: 301,
        expectedName: 'U2',
      },
    ])(
      'returns the expected result when $description',
      ({ setActive, activeId, expectedName }) => {
        const { result } = renderHook(() =>
          useDragAndDrop(1, makeContentWithUnscheduled(), vi.fn()),
        );

        if (setActive) {
          act(() => {
            result.current.handleDragStart({
              active: { id: activeId },
            } as unknown as DragStartEvent);
          });
        }

        expect(result.current.getActiveAttraction()?.name).toBe(expectedName);
      },
    );
  });
});
