import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import DrawerTab from './DrawerTab';

function renderTab(overrides: Partial<Parameters<typeof DrawerTab>[0]> = {}) {
  const props: Parameters<typeof DrawerTab>[0] = {
    label: '時間軸',
    controlsId: 'drawer',
    expanded: false,
    onToggle: vi.fn(),
    className: 'custom-area',
    ...overrides,
  };
  const { container } = render(<DrawerTab {...props} />);
  return { ...props, container };
}

/** Which chevron icon the container shows; lucide icons are bare svgs with no accessible name. */
function shownChevron(container: HTMLElement): 'left' | 'right' | null {
  // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container
  const icon = container.querySelector('svg');
  if (!icon) {
    return null;
  }
  return icon.classList.contains('lucide-chevrons-left') ? 'left' : 'right';
}

describe('DrawerTab', () => {
  it.each([
    { name: 'by default', selected: undefined, highlighted: false },
    { name: 'when selected is false', selected: false, highlighted: false },
    { name: 'when selected is true', selected: true, highlighted: true },
  ])('highlights the tab $name', ({ selected, highlighted }) => {
    renderTab({ selected });

    const tab = screen.getByRole('button', { name: '展開時間軸' });
    expect(tab).toHaveClass(
      highlighted ? 'text-primary' : 'text-muted-foreground',
    );
    expect(tab).not.toHaveClass(
      highlighted ? 'text-muted-foreground' : 'text-primary',
    );
  });

  it.each([
    { expanded: false, name: '展開時間軸' },
    { expanded: true, name: '收合時間軸' },
  ])(
    'is named "$name" with aria state when expanded=$expanded',
    ({ expanded, name }) => {
      renderTab({ expanded });

      const tab = screen.getByRole('button', { name });
      expect(tab).toHaveAttribute('aria-expanded', String(expanded));
      expect(tab).toHaveAttribute('aria-controls', 'drawer');
    },
  );

  it.each([
    { expanded: false, ariaLabel: undefined, name: '展開時間軸' },
    { expanded: true, ariaLabel: undefined, name: '收合時間軸' },
    {
      expanded: false,
      ariaLabel: '全螢幕展開時間軸',
      name: '全螢幕展開時間軸',
    },
    { expanded: true, ariaLabel: '全螢幕展開時間軸', name: '全螢幕展開時間軸' },
  ])(
    'is named "$name" when expanded=$expanded and ariaLabel=$ariaLabel',
    ({ expanded, ariaLabel, name }) => {
      renderTab({ expanded, ariaLabel });

      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    },
  );

  it.each([{ expanded: false }, { expanded: true }])(
    'calls onToggle when clicked while expanded=$expanded',
    async ({ expanded }) => {
      const user = userEvent.setup();
      const { onToggle } = renderTab({ expanded });

      await user.click(screen.getByRole('button'));

      expect(onToggle).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    { expanded: false, showChevrons: undefined, expected: 'right' },
    { expanded: true, showChevrons: undefined, expected: 'left' },
    { expanded: false, showChevrons: true, expected: 'right' },
    { expanded: true, showChevrons: true, expected: 'left' },
    { expanded: false, showChevrons: false, expected: null },
    { expanded: true, showChevrons: false, expected: null },
  ])(
    'shows the $expected chevron when expanded=$expanded and showChevrons=$showChevrons',
    ({ expanded, showChevrons, expected }) => {
      const { container } = renderTab({ expanded, showChevrons });

      expect(shownChevron(container)).toBe(expected);
    },
  );

  it.each([
    {
      name: 'works without a disabled reason',
      disabledReason: undefined,
      disabled: false,
      calls: 1,
      tone: 'hover:text-primary',
    },
    {
      name: 'is inert and explains why with a disabled reason',
      disabledReason: '額度已用完',
      disabled: true,
      calls: 0,
      tone: 'cursor-not-allowed',
    },
  ])('$name', async ({ disabledReason, disabled, calls, tone }) => {
    const user = userEvent.setup();
    const { onToggle } = renderTab({ disabledReason });
    const tab = screen.getByRole('button');

    await user.click(tab);

    expect(onToggle).toHaveBeenCalledTimes(calls);
    expect(tab.matches('[aria-disabled="true"]')).toBe(disabled);
    expect(tab.title).toBe(disabledReason ?? '');
    expect(tab).toHaveClass(tone);
  });

  it('shows its label as visible text', () => {
    renderTab();

    expect(screen.getByRole('button')).toHaveTextContent('時間軸');
  });

  it('lets touches through the touch area but not the button', () => {
    renderTab();

    const tab = screen.getByRole('button');
    // The touch area has no role or text of its own to query by.
    // eslint-disable-next-line testing-library/no-node-access
    const area = tab.parentElement;
    expect(area).toHaveClass('pointer-events-none', 'custom-area');
    expect(tab).toHaveClass('pointer-events-auto');
  });

  it('leaves the height of the touch area to the given className', () => {
    renderTab({ className: 'h-auto' });

    // The touch area has no role or text of its own to query by.
    // eslint-disable-next-line testing-library/no-node-access
    const area = screen.getByRole('button').parentElement;
    expect(area).toHaveClass('h-auto', 'w-14', 'shrink-0');
    expect(area).not.toHaveClass('h-32');
  });

  it('rounds only the outer (right) corners of the tab', () => {
    renderTab();

    const tab = screen.getByRole('button');
    expect(tab).toHaveClass('rounded-r-xl', 'border-l-0');
    expect(tab).not.toHaveClass('rounded-l-xl');
  });
});
