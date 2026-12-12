import { DndContext } from '@dnd-kit/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import UnscheduledTab from './UnscheduledTab';

// Records the arguments the tab passes to `useDroppable` so its id and
// `disabled` flag can be asserted without simulating a drag.
const dnd = vi.hoisted(() => ({ useDroppable: vi.fn() }));

vi.mock('@dnd-kit/core', async importOriginal => {
  const actual = await importOriginal<typeof import('@dnd-kit/core')>();
  return {
    ...actual,
    useDroppable: (args: Parameters<typeof actual.useDroppable>[0]) => {
      dnd.useDroppable(args);
      return actual.useDroppable(args);
    },
  };
});

function renderTab(
  overrides: Partial<Parameters<typeof UnscheduledTab>[0]> = {},
) {
  const props: Parameters<typeof UnscheduledTab>[0] = {
    count: 3,
    controlsId: 'drawer',
    onToggle: vi.fn(),
    className: 'tab-placement',
    ...overrides,
  };
  render(
    <DndContext>
      <UnscheduledTab {...props} />
    </DndContext>,
  );
  return props;
}

describe('UnscheduledTab', () => {
  it.each([{ count: 0 }, { count: 1 }, { count: 12 }])(
    'shows the label and the count $count',
    ({ count }) => {
      renderTab({ count });

      const tab = screen.getByRole('button', { name: '展開景點' });
      expect(tab).toHaveTextContent('景點');
      expect(tab).toHaveTextContent(String(count));
    },
  );

  it('exposes a collapsed state and the controlled panel id', () => {
    renderTab();

    const tab = screen.getByRole('button', { name: '展開景點' });
    expect(tab).toHaveAttribute('aria-expanded', 'false');
    expect(tab).toHaveAttribute('aria-controls', 'drawer');
  });

  it('applies the given className to the drop area next to its fixed classes', () => {
    renderTab({ className: 'lg:col-start-2 mt-10' });

    const tab = screen.getByRole('button', { name: '展開景點' });
    // The drop-area wrapper has no role or text to query by.
    // eslint-disable-next-line testing-library/no-node-access
    const area = tab.parentElement;
    [
      'lg:col-start-2',
      'mt-10',
      'pointer-events-none',
      'flex',
      'w-14',
      'shrink-0',
      'items-center',
    ].forEach(name => expect(area).toHaveClass(name));
    expect(area).not.toHaveClass('h-44');
  });

  describe('when alwaysOpen', () => {
    it('renders a disabled, highlighted label without toggle semantics', () => {
      renderTab({ alwaysOpen: true, count: 4 });

      const tab = screen.getByRole('button', { name: '景點' });
      expect(tab).toBeDisabled();
      expect(tab).not.toHaveAttribute('aria-expanded');
      expect(tab).not.toHaveAttribute('aria-controls');
      expect(tab).toHaveClass('text-primary', 'bg-card');
      expect(tab).toHaveTextContent('景點');
      expect(tab).toHaveTextContent('4');
    });

    it('has no expand button', () => {
      renderTab({ alwaysOpen: true });

      expect(
        screen.queryByRole('button', { name: '展開景點' }),
      ).not.toBeInTheDocument();
    });

    it('does not call onToggle when clicked', async () => {
      const user = userEvent.setup();
      const { onToggle } = renderTab({ alwaysOpen: true });

      await user.click(screen.getByRole('button', { name: '景點' }));

      expect(onToggle).not.toHaveBeenCalled();
    });
  });

  it('keeps the oversized drop area from blocking touches on the page', () => {
    renderTab();

    const tab = screen.getByRole('button', { name: '展開景點' });
    // The drop-area wrapper has no role or text to query by.
    // eslint-disable-next-line testing-library/no-node-access
    expect(tab.parentElement).toHaveClass('pointer-events-none');
    expect(tab).toHaveClass('pointer-events-auto');
  });

  it('calls onToggle when clicked', async () => {
    const user = userEvent.setup();
    const { onToggle } = renderTab();

    await user.click(screen.getByRole('button', { name: '展開景點' }));

    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('registers the unscheduled-tab droppable', () => {
    dnd.useDroppable.mockClear();

    renderTab();

    expect(dnd.useDroppable).toHaveBeenCalledWith({ id: 'unscheduled-tab' });
  });
});
