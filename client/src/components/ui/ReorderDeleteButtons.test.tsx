import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import ReorderDeleteButtons from './ReorderDeleteButtons';

function renderButtons(isFirst = false, isLast = false) {
  const onMove = vi.fn();
  const onDelete = vi.fn();
  render(
    <ReorderDeleteButtons
      name='餐廳'
      isFirst={isFirst}
      isLast={isLast}
      onMove={onMove}
      onDelete={onDelete}
    />,
  );
  return { onMove, onDelete };
}

describe('ReorderDeleteButtons', () => {
  it.each([
    { button: '上移 餐廳', direction: -1 },
    { button: '下移 餐廳', direction: 1 },
  ])('$button moves by $direction', async ({ button, direction }) => {
    const { onMove } = renderButtons();

    await userEvent.setup().click(screen.getByRole('button', { name: button }));

    expect(onMove).toHaveBeenCalledWith(direction);
  });

  it('deletes', async () => {
    const { onDelete } = renderButtons();

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: '刪除 餐廳' }));

    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it.each([
    { name: 'the first row', isFirst: true, isLast: false, off: '上移 餐廳' },
    { name: 'the last row', isFirst: false, isLast: true, off: '下移 餐廳' },
  ])('disables $off on $name', ({ isFirst, isLast, off }) => {
    renderButtons(isFirst, isLast);

    expect(screen.getByRole('button', { name: off })).toBeDisabled();
  });
});
