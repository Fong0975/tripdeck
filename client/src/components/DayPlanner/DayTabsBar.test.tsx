import { DndContext } from '@dnd-kit/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { makeDay } from '@/test-utils/fixtures';

import DayTabsBar from './DayTabsBar';

const days = [
  makeDay({ id: 1, day: 1, date: '2026-08-20' }),
  makeDay({ id: 2, day: 2, date: '2026-08-21' }),
  makeDay({ id: 3, day: 3, date: '2026-08-22' }),
];

function setup(selectedIndex: number) {
  const onSelect = vi.fn();
  render(
    <DndContext>
      <DayTabsBar
        days={days}
        selectedIndex={selectedIndex}
        onSelect={onSelect}
      />
    </DndContext>,
  );
  return { onSelect };
}

describe('DayTabsBar', () => {
  it('renders one button per day with its day number and short date', () => {
    setup(0);

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(3);
    expect(buttons[0]).toHaveTextContent('第 1 天');
    expect(buttons[0]).toHaveTextContent('8/20');
    expect(buttons[2]).toHaveTextContent('第 3 天');
    expect(buttons[2]).toHaveTextContent('8/22');
  });

  it.each([0, 1, 2])('marks only day index %i as pressed', selectedIndex => {
    setup(selectedIndex);

    screen.getAllByRole('button').forEach((button, index) => {
      expect(button).toHaveAttribute(
        'aria-pressed',
        String(index === selectedIndex),
      );
    });
  });

  it.each([0, 1, 2])(
    'calls onSelect with %i when that day is clicked',
    async index => {
      const user = userEvent.setup();
      const { onSelect } = setup(1);

      await user.click(screen.getAllByRole('button')[index]);

      expect(onSelect).toHaveBeenCalledWith(index);
    },
  );
});
