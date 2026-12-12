import { describe, expect, it, vi } from 'vitest';

import { showToast } from '@/components/ui/toast';
import { makeContent, makeTrip } from '@/test-utils/fixtures';
import { updateDay } from '@/utils/storage';

import { useDayNoteActions } from './useDayNoteActions';

vi.mock('@/utils/storage');

vi.mock('@/components/ui/toast');

const data = { notes: 'New notes', locations: ['Tokyo'] };

describe('useDayNoteActions', () => {
  it.each([
    { description: 'trip is null', trip: null, content: makeContent() },
    { description: 'content is null', trip: makeTrip(), content: null },
  ])('does nothing when $description', async ({ trip, content }) => {
    const reloadContent = vi.fn();
    const closeModal = vi.fn();
    const { handleSaveDay } = useDayNoteActions(
      trip,
      content,
      reloadContent,
      closeModal,
    );

    await handleSaveDay(0, data);

    expect(updateDay).not.toHaveBeenCalled();
    expect(reloadContent).not.toHaveBeenCalled();
    expect(closeModal).not.toHaveBeenCalled();
  });

  it('updates the day, reloads content, and closes the modal', async () => {
    const reloadContent = vi.fn();
    const closeModal = vi.fn();
    const { handleSaveDay } = useDayNoteActions(
      makeTrip(),
      makeContent(),
      reloadContent,
      closeModal,
    );

    await handleSaveDay(0, data);

    expect(updateDay).toHaveBeenCalledWith(1, 10, data);
    expect(reloadContent).toHaveBeenCalledTimes(1);
    expect(closeModal).toHaveBeenCalledTimes(1);
    expect(showToast).toHaveBeenCalledWith('success', '已儲存當日設定。');
  });

  it('shows an error toast and does not reload or close the modal when saving fails', async () => {
    const reloadContent = vi.fn();
    const closeModal = vi.fn();
    vi.mocked(updateDay).mockRejectedValue(new Error('network error'));
    const { handleSaveDay } = useDayNoteActions(
      makeTrip(),
      makeContent(),
      reloadContent,
      closeModal,
    );

    await handleSaveDay(0, data);

    expect(reloadContent).not.toHaveBeenCalled();
    expect(closeModal).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith(
      'error',
      '儲存當日設定失敗，請稍後再試',
    );
  });
});
