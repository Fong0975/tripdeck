import { DndContext } from '@dnd-kit/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { makeAttraction } from '@/test-utils/fixtures';
import type { Attraction } from '@/types';

import UnscheduledPanel from './index';

vi.mock('../AttractionCard', () => ({
  default: (props: {
    attraction: Attraction;
    onEdit: (a: Attraction) => void;
    onDelete: (id: number) => void;
    onDuplicate: (a: Attraction) => void;
  }) => {
    const { attraction, onEdit, onDelete, onDuplicate } = props;
    return (
      <div>
        <span>attraction-{attraction.id}</span>
        <button onClick={() => onEdit(attraction)}>edit-{attraction.id}</button>
        <button onClick={() => onDelete(attraction.id)}>
          delete-{attraction.id}
        </button>
        <button onClick={() => onDuplicate(attraction)}>
          duplicate-{attraction.id}
        </button>
      </div>
    );
  },
}));

function setup(attractions: Attraction[]) {
  const callbacks = {
    onAdd: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    onDuplicate: vi.fn(),
  };
  render(
    <DndContext>
      <UnscheduledPanel attractions={attractions} {...callbacks} />
    </DndContext>,
  );
  return callbacks;
}

describe('UnscheduledPanel', () => {
  it.each([
    { count: 0, showsEmpty: true },
    { count: 1, showsEmpty: false },
    { count: 3, showsEmpty: false },
  ])(
    'with $count attractions shows the count and empty state=$showsEmpty',
    ({ count, showsEmpty }) => {
      const attractions = Array.from({ length: count }, (_, i) =>
        makeAttraction({ id: i + 1 }),
      );

      setup(attractions);

      expect(
        screen.getByRole('region', { name: '未排程景點' }),
      ).toHaveTextContent(`未排程景點${count}`);
      expect(screen.queryByText(/尚無未排程景點/) !== null).toBe(showsEmpty);
      attractions.forEach(a =>
        expect(screen.getByText(`attraction-${a.id}`)).toBeInTheDocument(),
      );
    },
  );

  it('calls onAdd when the add button is clicked', async () => {
    const user = userEvent.setup();
    const callbacks = setup([]);

    await user.click(screen.getByText('新增景點'));

    expect(callbacks.onAdd).toHaveBeenCalledTimes(1);
  });

  it('forwards card callbacks with the attraction', async () => {
    const user = userEvent.setup();
    const attraction = makeAttraction({ id: 4 });
    const callbacks = setup([attraction]);

    await user.click(screen.getByText('edit-4'));
    await user.click(screen.getByText('delete-4'));
    await user.click(screen.getByText('duplicate-4'));

    expect(callbacks.onEdit).toHaveBeenCalledWith(attraction);
    expect(callbacks.onDelete).toHaveBeenCalledWith(4);
    expect(callbacks.onDuplicate).toHaveBeenCalledWith(attraction);
  });
});
