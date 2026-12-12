import type { UpdateDayBody } from '@tripdeck/shared';

import type { Trip, TripContent } from '@/types';
import { updateDay } from '@/utils/storage';

import { runMutation } from './runMutation';

/**
 * Save handler for a day's settings (notes and locations), bound to the current trip/content and
 * reload/close callbacks from the page.
 */
export function useDayNoteActions(
  trip: Trip | null,
  content: TripContent | null,
  reloadContent: () => Promise<void>,
  closeModal: () => void,
) {
  const handleSaveDay = async (dayIndex: number, data: UpdateDayBody) => {
    if (!trip || !content) {
      return;
    }
    await runMutation(
      () => updateDay(trip.id, content.days[dayIndex].id, data),
      {
        reload: reloadContent,
        onSuccess: closeModal,
        success: '已儲存當日設定。',
        error: '儲存當日設定失敗，請稍後再試',
      },
    );
  };

  return { handleSaveDay };
}
