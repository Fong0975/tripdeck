import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { makeTrip } from '@/test-utils/fixtures';
import { byAriaLabel } from '@/test-utils/queries';
import { makeMounter } from '@/test-utils/render';

import TripHeader from './TripHeader';

const renderHeader = makeMounter(TripHeader, () => ({
  trip: makeTrip({ title: 'Japan Trip' }),
  onBack: vi.fn(),
  onExport: vi.fn(),
  onOpenTimeline: vi.fn(),
  onEdit: vi.fn(),
}));

/**
 * The collapsed summary and the expanded details section (rendered by the
 * child `TripHeaderSummary`) are both kept mounted at all times, marked via
 * `role='group'` — only one is ever visible (`aria-hidden='false'`) at a
 * time. `hidden: true` is required because `getByRole` otherwise excludes
 * elements hidden via aria-hidden. Presentational behavior of that section
 * is covered by TripHeaderSummary.test.tsx; the tests here cover only what
 * TripHeader itself owns: navigation buttons and the shared expand state.
 *
 * Per the ARIA accname spec, an `aria-hidden="true"` element's computed
 * accessible name is always `""` regardless of its `aria-label` — so a
 * literal `name` string never matches it while collapsed. `byAriaLabel`
 * reads the raw `aria-label` attribute to sidestep that.
 */
function getDetailsGroup() {
  return screen.getByRole('group', {
    name: byAriaLabel('旅程詳細資訊'),
    hidden: true,
  });
}

describe('TripHeader', () => {
  it('calls onBack when the back button is clicked', async () => {
    const onBack = vi.fn();
    const user = userEvent.setup();
    renderHeader({ onBack });

    await user.click(screen.getByLabelText('返回首頁'));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('lists the edit, timeline and export entries in that order in the menu', () => {
    renderHeader();

    expect(
      within(screen.getByRole('menu'))
        .getAllByRole('menuitem')
        .map(item => item.textContent),
    ).toEqual(['編輯', '時間軸', '匯出']);
  });

  it.each([
    { entry: '編輯', hiddenOnDesktop: true },
    { entry: '時間軸', hiddenOnDesktop: false },
    { entry: '匯出', hiddenOnDesktop: false },
  ])(
    'shows the "$entry" menu entry only on small screens: $hiddenOnDesktop',
    ({ entry, hiddenOnDesktop }) => {
      renderHeader();

      const item = screen.getByRole('menuitem', { name: entry });
      if (hiddenOnDesktop) {
        expect(item).toHaveClass('sm:hidden');
      } else {
        expect(item).not.toHaveClass('sm:hidden');
      }
    },
  );

  it.each([
    { entry: '編輯', handler: 'onEdit' },
    { entry: '匯出', handler: 'onExport' },
    { entry: '時間軸', handler: 'onOpenTimeline' },
  ] as const)(
    'calls $handler once when "$entry" is chosen',
    async ({ entry, handler }) => {
      const callback = vi.fn();
      const user = userEvent.setup();
      renderHeader({ [handler]: callback });

      await user.click(screen.getByRole('menuitem', { name: entry }));

      expect(callback).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    { exporting: false, expectedLabel: '匯出', expectedDisabled: false },
    { exporting: true, expectedLabel: '匯出中…', expectedDisabled: true },
  ])(
    'shows "$expectedLabel" and disabled=$expectedDisabled',
    ({ exporting, expectedLabel, expectedDisabled }) => {
      renderHeader({ exporting });

      expect(screen.getByText(expectedLabel)).toBeInTheDocument();
      const exportButton = screen.getByTitle('匯出行程');
      if (expectedDisabled) {
        expect(exportButton).toBeDisabled();
      } else {
        expect(exportButton).toBeEnabled();
      }
    },
  );

  it('expands on mouse enter and collapses on mouse leave', async () => {
    const user = userEvent.setup();
    renderHeader({
      trip: makeTrip({ title: 'Japan Trip', destination: 'Tokyo' }),
    });

    const title = screen.getByText('Japan Trip');

    expect(getDetailsGroup()).toHaveAttribute('aria-hidden', 'true');

    await user.hover(title);

    expect(getDetailsGroup()).toHaveAttribute('aria-hidden', 'false');

    await user.unhover(title);

    expect(getDetailsGroup()).toHaveAttribute('aria-hidden', 'true');
  });

  it('toggles the details section when the edge chevron button is clicked', async () => {
    const user = userEvent.setup();
    renderHeader({
      trip: makeTrip({ title: 'Japan Trip', destination: 'Tokyo' }),
    });

    expect(getDetailsGroup()).toHaveAttribute('aria-hidden', 'true');

    await user.click(screen.getByLabelText('展開旅程詳細資訊'));

    expect(getDetailsGroup()).toHaveAttribute('aria-hidden', 'false');

    await user.click(screen.getByLabelText('收合旅程詳細資訊'));

    expect(getDetailsGroup()).toHaveAttribute('aria-hidden', 'true');
  });
});
