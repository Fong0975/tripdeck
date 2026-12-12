import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import Dialog from './Dialog';

function Harness({ portal }: { portal?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>open</button>
      {open && (
        <Dialog
          labelledBy='title'
          panelClassName=''
          portal={portal}
          onClose={() => setOpen(false)}
        >
          <h2 id='title'>Title</h2>
          <button>first</button>
          <button>last</button>
        </Dialog>
      )}
    </>
  );
}

async function openDialog(portal?: boolean) {
  const user = userEvent.setup();
  render(<Harness portal={portal} />);
  await user.click(screen.getByRole('button', { name: 'open' }));
  return user;
}

describe('Dialog', () => {
  it.each([{ portal: false }, { portal: true }])(
    'is a named modal dialog that takes focus (portal: $portal)',
    async ({ portal }) => {
      await openDialog(portal);

      const dialog = screen.getByRole('dialog', { name: 'Title' });
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(dialog).toHaveFocus();
    },
  );

  it.each([
    { name: 'Tab', shift: false, order: ['first', 'last', 'first'] },
    { name: 'Shift+Tab', shift: true, order: ['last', 'first', 'last'] },
  ])('keeps focus inside when pressing $name', async ({ shift, order }) => {
    const user = await openDialog();

    for (const name of order) {
      await user.tab({ shift });
      expect(screen.getByRole('button', { name })).toHaveFocus();
    }
  });

  it('closes on Escape and returns focus to the opener', async () => {
    const user = await openDialog();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'open' })).toHaveFocus();
  });

  it('traps focus in the top-most dialog only', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Dialog labelledBy='a' panelClassName='' onClose={vi.fn()}>
          <h2 id='a'>Below</h2>
          <button>below</button>
        </Dialog>
        <Dialog labelledBy='b' panelClassName='' onClose={vi.fn()}>
          <h2 id='b'>Above</h2>
          <button>above</button>
        </Dialog>
      </>,
    );

    await user.tab();
    await user.tab();

    expect(screen.getByRole('button', { name: 'above' })).toHaveFocus();
  });
});
