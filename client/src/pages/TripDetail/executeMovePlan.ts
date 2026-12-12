import { showToast } from '@/components/ui/toast';
import { moveAttraction, reorderAttractions } from '@/utils/storage';

import type { MovePlan } from './planMove';

/**
 * Sends a finished drag to the server and refetches the trip content,
 * reporting a failure with a toast.
 *
 * @param tripId - The trip being edited.
 * @param plan - The reorder or move to perform.
 * @param onReload - Refetches the trip content.
 * @returns A promise that settles once the content reflects the outcome.
 */
export function executeMovePlan(
  tripId: number,
  plan: MovePlan,
  onReload: () => Promise<void>,
): Promise<void> {
  if (plan.type === 'reorder') {
    return reorderAttractions(tripId, plan.dayId, plan.orderedIds)
      .then(() => onReload())
      .catch(() => showToast('error', '調整景點順序失敗，請稍後再試'));
  }
  // Reload on failure too: the server may have rejected a move based on stale
  // client state (e.g. the day was deleted elsewhere).
  return moveAttraction(
    tripId,
    plan.attractionId,
    plan.targetDayId,
    plan.targetIndex,
  )
    .catch(() => showToast('error', '移動景點失敗，請稍後再試'))
    .then(() => onReload());
}
