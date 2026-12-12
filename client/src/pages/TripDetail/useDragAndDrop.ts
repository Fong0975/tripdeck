import {
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useState } from 'react';

import { showToast } from '@/components/ui/toast';
import type { Attraction, TripContent } from '@/types';
import { moveAttraction, reorderAttractions } from '@/utils/storage';

import { planMove, type MovePlan } from './planMove';

/**
 * Drag-and-drop state for the planner: sensors, the dragged attraction, and
 * the execution of the resulting reorder/move. A move that would drop
 * existing connections is held back until `confirmMove` / `cancelMove`.
 *
 * @param tripId - The trip being edited, or null while it loads.
 * @param content - The loaded trip content, or null while it loads.
 * @param onReload - Refetches the trip content after a change.
 */
export function useDragAndDrop(
  tripId: number | null,
  content: TripContent | null,
  onReload: () => Promise<void>,
) {
  const [activeAttractionId, setActiveAttractionId] = useState<number | null>(
    null,
  );
  const [pendingMove, setPendingMove] = useState<MovePlan | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveAttractionId(event.active.id as number);
  };

  const perform = (plan: MovePlan) => {
    /* v8 ignore next 3 -- defensive guard; tripId is always set once a drag is possible */
    if (!tripId) {
      return;
    }
    if (plan.type === 'reorder') {
      void reorderAttractions(tripId, plan.dayId, plan.orderedIds)
        .then(() => onReload())
        .catch(() => showToast('error', '調整景點順序失敗，請稍後再試'));
      return;
    }
    // Reload on failure too: the server may have rejected a move based on
    // stale client state (e.g. the day was deleted elsewhere).
    void moveAttraction(
      tripId,
      plan.attractionId,
      plan.targetDayId,
      plan.targetIndex,
    )
      .catch(() => showToast('error', '移動景點失敗，請稍後再試'))
      .then(() => onReload());
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveAttractionId(null);
    const { active, over } = event;
    if (!over || !content || !tripId) {
      return;
    }

    const plan = planMove(content, active.id, over.id);
    if (!plan) {
      return;
    }
    if (plan.brokenConnections > 0) {
      setPendingMove(plan);
      return;
    }
    perform(plan);
  };

  const confirmMove = () => {
    if (pendingMove) {
      perform(pendingMove);
    }
    setPendingMove(null);
  };

  const cancelMove = () => {
    setPendingMove(null);
  };

  const getActiveAttraction = (): Attraction | undefined => {
    if (!activeAttractionId || !content) {
      return undefined;
    }
    return [
      ...content.days.flatMap(day => day.attractions),
      ...content.unscheduledAttractions,
    ].find(a => a.id === activeAttractionId);
  };

  return {
    sensors,
    activeAttractionId,
    handleDragStart,
    handleDragEnd,
    getActiveAttraction,
    showMoveConfirm: pendingMove !== null,
    confirmMove,
    cancelMove,
  };
}
