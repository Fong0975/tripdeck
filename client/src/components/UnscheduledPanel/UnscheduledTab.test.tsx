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
    expanded: false,
    onToggle: vi.fn(),
    dropDisabled: false,
    className: 'tab-placement',
    ...overrides,
  };
  const { container } = render(
    <DndContext>
      <UnscheduledTab {...props} />
    </DndContext>,
  );
  return { ...props, container };
}

/** Whether the container shows a chevron icon; lucide icons are bare svgs with no accessible name. */
function hasChevron(container: HTMLElement): boolean {
  // Icons have no role or text to query by.
  // eslint-disable-next-line testing-library/no-container
  return container.querySelector('svg') !== null;
}

describe('UnscheduledTab', () => {
  it.each([{ count: 0 }, { count: 1 }, { count: 12 }])(
    'shows the label and the count $count',
    ({ count }) => {
      renderTab({ count });

      const tab = screen.getByRole('button', { name: '展開未排程景點' });
      expect(tab).toHaveTextContent('未排程景點');
      expect(tab).toHaveTextContent(String(count));
    },
  );

  it.each([
    { expanded: false, name: '展開未排程景點' },
    { expanded: true, name: '收合未排程景點' },
  ])(
    'exposes aria-expanded=$expanded, the label "$name" and the controlled drawer id',
    ({ expanded, name }) => {
      renderTab({ expanded });

      const tab = screen.getByRole('button', { name });
      expect(tab).toHaveAttribute('aria-expanded', String(expanded));
      expect(tab).toHaveAttribute('aria-controls', 'drawer');
    },
  );

  it('applies the given className to the drop area next to its fixed classes', () => {
    renderTab({ className: 'lg:col-start-2 mt-10' });

    const tab = screen.getByRole('button', { name: '展開未排程景點' });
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

  it.each([
    {
      expanded: false,
      alwaysOpen: false,
      showChevrons: undefined,
      expected: true,
    },
    {
      expanded: true,
      alwaysOpen: false,
      showChevrons: undefined,
      expected: true,
    },
    { expanded: false, alwaysOpen: false, showChevrons: true, expected: true },
    {
      expanded: false,
      alwaysOpen: false,
      showChevrons: false,
      expected: false,
    },
    { expanded: true, alwaysOpen: false, showChevrons: false, expected: false },
    { expanded: false, alwaysOpen: true, showChevrons: true, expected: false },
  ])(
    'shows a chevron: $expected when expanded=$expanded, alwaysOpen=$alwaysOpen and showChevrons=$showChevrons',
    ({ expanded, alwaysOpen, showChevrons, expected }) => {
      const { container } = renderTab({ expanded, alwaysOpen, showChevrons });

      expect(hasChevron(container)).toBe(expected);
    },
  );

  describe('when alwaysOpen', () => {
    it('renders a disabled, highlighted label without toggle semantics', () => {
      renderTab({ alwaysOpen: true, expanded: false, count: 4 });

      const tab = screen.getByRole('button', { name: '未排程景點' });
      expect(tab).toBeDisabled();
      expect(tab).not.toHaveAttribute('aria-expanded');
      expect(tab).not.toHaveAttribute('aria-controls');
      expect(tab).toHaveClass('text-primary', 'bg-card');
      expect(tab).toHaveTextContent('未排程景點');
      expect(tab).toHaveTextContent('4');
    });

    it.each([
      { name: '展開未排程景點', expanded: false },
      { name: '收合未排程景點', expanded: true },
    ])('has no "$name" button', ({ name, expanded }) => {
      renderTab({ alwaysOpen: true, expanded });

      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    });

    it('does not call onToggle when clicked', async () => {
      const user = userEvent.setup();
      const { onToggle } = renderTab({ alwaysOpen: true });

      await user.click(screen.getByRole('button', { name: '未排程景點' }));

      expect(onToggle).not.toHaveBeenCalled();
    });
  });

  it('keeps the oversized drop area from blocking touches on the page', () => {
    renderTab();

    const tab = screen.getByRole('button', { name: '展開未排程景點' });
    // The drop-area wrapper has no role or text to query by.
    // eslint-disable-next-line testing-library/no-node-access
    expect(tab.parentElement).toHaveClass('pointer-events-none');
    expect(tab).toHaveClass('pointer-events-auto');
  });

  it.each([
    { expanded: false, name: '展開未排程景點' },
    { expanded: true, name: '收合未排程景點' },
  ])(
    'calls onToggle when clicked while expanded=$expanded',
    async ({ expanded, name }) => {
      const user = userEvent.setup();
      const { onToggle } = renderTab({ expanded });

      await user.click(screen.getByRole('button', { name }));

      expect(onToggle).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    { dropDisabled: false, expected: false },
    { dropDisabled: true, expected: true },
  ])(
    'registers the unscheduled-tab droppable with disabled=$expected when dropDisabled=$dropDisabled',
    ({ dropDisabled, expected }) => {
      dnd.useDroppable.mockClear();

      renderTab({ dropDisabled });

      expect(dnd.useDroppable).toHaveBeenCalledWith({
        id: 'unscheduled-tab',
        disabled: expected,
      });
    },
  );
});
