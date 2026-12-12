import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import FullScreenModal from './FullScreenModal';

function renderModal() {
  const onClose = vi.fn();
  const view = render(
    <FullScreenModal title='標題' onClose={onClose}>
      內容
    </FullScreenModal>,
  );
  return { ...view, onClose };
}

describe('FullScreenModal', () => {
  it('renders a dialog named by its title into the document body', () => {
    const { container } = renderModal();

    expect(screen.getByRole('dialog', { name: '標題' })).toHaveTextContent(
      '內容',
    );
    expect(container).toBeEmptyDOMElement();
  });

  it.each([
    {
      description: 'Escape is pressed',
      act: (user: ReturnType<typeof userEvent.setup>) =>
        user.keyboard('{Escape}'),
    },
    {
      description: 'the close button is clicked',
      act: (user: ReturnType<typeof userEvent.setup>) =>
        user.click(screen.getByRole('button', { name: '關閉' })),
    },
  ])('closes when $description', async ({ act }) => {
    const user = userEvent.setup();
    const { onClose } = renderModal();

    await act(user);

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
