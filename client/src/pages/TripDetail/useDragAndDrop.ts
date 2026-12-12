import {
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useRef, useState } from 'react';

import type { Attraction, TripContent } from '@/types';
import { isTabDroppableId } from '@/utils/dndIds';

import { isSameList, resolveDropTarget } from './dragTarget';
import { executeMovePlan } from './executeMovePlan';
import { placeDraggedCard } from './placeDraggedCard';
import { planMove, type MovePlan } from './planMove';

/** A finished drag: what to send, and the board as it looks once applied. */
interface Drop {
  plan: MovePlan;
  board: TripContent;
}

/** Whether the dragged card sits past the middle of the card it is over. */
function isBelowMiddle({ active, over }: DragOverEvent): boolean {
  const dragged = active.rect?.current.translated;
  return (
    !!dragged && !!over && dragged.top > over.rect.top + over.rect.height / 2
  );
}

/**
 * Drag-and-drop state for the planner: sensors, the dragged attraction, the
 * board as it looks while dragging, and the execution of the resulting
 * reorder/move. A card dragged into the other list joins it right away, so its
 * position there is chosen within the same drag. The new order stays on screen
 * until the server answers. A move that would drop existing connections is
 * held back until `confirmMove` / `cancelMove`.
 *
 * @param tripId - The trip being edited, or null while it loads.
 * @param content - The loaded trip content, or null while it loads.
 * @param onReload - Refetches the trip content after a change.
 * @returns The handlers, and `boardContent`: the content to draw the board
 * with.
 */
export function useDragAndDrop(
  tripId: number | null,
  content: TripContent | null,
  onReload: () => Promise<void>,
) {
  const [activeAttractionId, setActiveAttractionId] = useState<number | null>(
    null,
  );
  const [draft, setDraft] = useState<TripContent | null>(null);
  const [pendingDrop, setPendingDrop] = useState<Drop | null>(null);
  /** The board as it was when the current drag started. */
  const dragOrigin = useRef<TripContent | null>(null);
  const boardContent = draft ?? content;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const handleDragStart = (event: DragStartEvent) => {
    dragOrigin.current = boardContent;
    setActiveAttractionId(event.active.id as number);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    // Hovering a tab is not a position in a list, so nothing is previewed.
    if (!over || !boardContent || isTabDroppableId(over.id)) {
      return;
    }
    const drop = resolveDropTarget(
      boardContent.days,
      boardContent.unscheduledAttractions,
      active.id,
      over.id,
    );
    // Within one list the sortable strategy already makes room for the card.
    if (!drop || isSameList(drop.source, drop.target)) {
      return;
    }
    setDraft(
      placeDraggedCard(boardContent, active.id, over.id, isBelowMiddle(event)),
    );
  };

  const endDrag = () => {
    dragOrigin.current = null;
    setActiveAttractionId(null);
  };

  const perform = ({ plan, board }: Drop) => {
    /* v8 ignore next 3 -- defensive guard; tripId is always set once a drag is possible */
    if (!tripId) {
      return;
    }
    void executeMovePlan(tripId, plan, onReload).finally(() =>
      // A later drag may already own the draft.
      setDraft(current => (current === board ? null : current)),
    );
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const origin = dragOrigin.current ?? boardContent;
    endDrag();
    const { active, over } = event;
    if (!over || !origin || !boardContent || !tripId) {
      setDraft(null);
      return;
    }

    const board = placeDraggedCard(boardContent, active.id, over.id);
    const plan = planMove(origin, board, active.id);
    if (!plan) {
      setDraft(null);
      return;
    }
    setDraft(board);
    if (plan.brokenConnections > 0) {
      setPendingDrop({ plan, board });
      return;
    }
    perform({ plan, board });
  };

  const handleDragCancel = () => {
    endDrag();
    setDraft(null);
  };

  const confirmMove = () => {
    if (pendingDrop) {
      perform(pendingDrop);
    }
    setPendingDrop(null);
  };

  const cancelMove = () => {
    setPendingDrop(null);
    setDraft(null);
  };

  const getActiveAttraction = (): Attraction | undefined => {
    if (!activeAttractionId || !boardContent) {
      return undefined;
    }
    return [
      ...boardContent.days.flatMap(day => day.attractions),
      ...boardContent.unscheduledAttractions,
    ].find(a => a.id === activeAttractionId);
  };

  return {
    sensors,
    boardContent,
    activeAttractionId,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    handleDragCancel,
    getActiveAttraction,
    showMoveConfirm: pendingDrop !== null,
    confirmMove,
    cancelMove,
  };
}
