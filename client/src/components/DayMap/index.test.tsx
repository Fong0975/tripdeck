import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { makeDay } from '@/test-utils/fixtures';

import type { DayMapPanelProps } from './DayMapPanel';

import DayMapModal from './index';

vi.mock('./DayMapPanel', () => ({
  default: ({ activeIndex, onSelectDay }: DayMapPanelProps) => (
    <button type='button' onClick={() => onSelectDay(1)}>
      panel-day-{activeIndex}
    </button>
  ),
}));

const DAYS = [makeDay({ id: 1, day: 1 }), makeDay({ id: 2, day: 2 })];

function renderModal(initialDayIndex = 0) {
  const onClose = vi.fn();
  const view = render(
    <DayMapModal
      tripId={7}
      days={DAYS}
      unscheduledAttractions={[]}
      initialDayIndex={initialDayIndex}
      onClose={onClose}
    />,
  );
  return { ...view, onClose };
}

describe('DayMapModal', () => {
  it.each([0, 1])('opens on the day at index %i', initialDayIndex => {
    renderModal(initialDayIndex);

    expect(
      screen.getByRole('dialog', { name: '行程地圖' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`panel-day-${initialDayIndex}`),
    ).toBeInTheDocument();
  });

  it('keeps its own day selection', async () => {
    const user = userEvent.setup();
    renderModal(0);

    await user.click(screen.getByText('panel-day-0'));

    expect(screen.getByText('panel-day-1')).toBeInTheDocument();
  });

  it('closes when the close button is clicked', async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();

    await user.click(screen.getByRole('button', { name: '關閉' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders nothing when the initial day does not exist', () => {
    renderModal(9);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
