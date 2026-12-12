import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import PlannerBottomBar from './PlannerBottomBar';

// Records the arguments the bar passes to `useDroppable` so its id and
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

function renderBar(
  overrides: Partial<Parameters<typeof PlannerBottomBar>[0]> = {},
) {
  const props: Parameters<typeof PlannerBottomBar>[0] = {
    unscheduledCount: 3,
    unscheduledPanelId: 'pool',
    timelinePanelId: 'timeline',
    unscheduledOpen: false,
    timelineOpen: false,
    highlighted: false,
    onToggleUnscheduled: vi.fn(),
    onToggleTimeline: vi.fn(),
    ...overrides,
  };
  render(<PlannerBottomBar {...props} />);
  return props;
}

describe('PlannerBottomBar', () => {
  it.each([
    {
      open: false,
      name: '展開景點',
      controls: 'pool',
      handler: 'onToggleUnscheduled',
    },
    {
      open: true,
      name: '收合景點',
      controls: 'pool',
      handler: 'onToggleUnscheduled',
    },
    {
      open: false,
      name: '展開時間軸',
      controls: 'timeline',
      handler: 'onToggleTimeline',
    },
    {
      open: true,
      name: '收合時間軸',
      controls: 'timeline',
      handler: 'onToggleTimeline',
    },
  ] as const)(
    'offers "$name" for its drawer and toggles it',
    async ({ open, name, controls, handler }) => {
      const user = userEvent.setup();
      const { [handler]: onToggle } = renderBar({
        unscheduledOpen: open,
        timelineOpen: open,
      });

      const button = screen.getByRole('button', { name });
      expect(button).toHaveAttribute('aria-expanded', String(open));
      expect(button).toHaveAttribute('aria-controls', controls);

      await user.click(button);

      expect(onToggle).toHaveBeenCalledTimes(1);
    },
  );

  it('shows the number of unscheduled attractions', () => {
    renderBar({ unscheduledCount: 12 });

    expect(screen.getByRole('button', { name: '展開景點' })).toHaveTextContent(
      '12',
    );
  });

  it.each([{ highlighted: false }, { highlighted: true }])(
    'outlines the unscheduled button only when highlighted=$highlighted',
    ({ highlighted }) => {
      renderBar({ highlighted });

      const button = expect(screen.getByRole('button', { name: '展開景點' }));
      (highlighted ? button : button.not).toHaveClass('border-primary');
    },
  );

  it.each([{ unscheduledOpen: false }, { unscheduledOpen: true }])(
    'accepts drops unless the drawer is open ($unscheduledOpen)',
    ({ unscheduledOpen }) => {
      dnd.useDroppable.mockClear();

      renderBar({ unscheduledOpen });

      expect(dnd.useDroppable).toHaveBeenCalledWith({
        id: 'unscheduled-tab',
        disabled: unscheduledOpen,
      });
    },
  );
});
