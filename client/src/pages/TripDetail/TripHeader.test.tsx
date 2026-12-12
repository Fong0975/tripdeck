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

  it('lists the edit and export entries in that order in the menu', () => {
    renderHeader();

    expect(
      within(screen.getByRole('menu'))
        .getAllByRole('menuitem')
        .map(item => item.textContent),
    ).toEqual(['編輯', '匯出']);
  });

  it('shows the export button on wide screens and the menu on narrow ones', () => {
    renderHeader();

    expect(screen.getByRole('button', { name: '匯出' })).toHaveClass(
      'max-sm:hidden',
    );
    const menu = screen.getByTestId('trip-menu');
    expect(menu).toHaveClass('sm:hidden');
    expect(menu).toContainElement(screen.getByRole('menu'));
  });

  it.each([
    { role: 'menuitem', entry: '編輯', handler: 'onEdit' },
    { role: 'menuitem', entry: '匯出', handler: 'onExport' },
    { role: 'button', entry: '匯出', handler: 'onExport' },
  ] as const)(
    'calls $handler once when the "$entry" $role is chosen',
    async ({ role, entry, handler }) => {
      const callback = vi.fn();
      const user = userEvent.setup();
      renderHeader({ [handler]: callback });

      await user.click(screen.getByRole(role, { name: entry }));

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

      for (const role of ['button', 'menuitem']) {
        const exportControl = screen.getByRole(role, { name: expectedLabel });
        if (expectedDisabled) {
          expect(exportControl).toBeDisabled();
        } else {
          expect(exportControl).toBeEnabled();
        }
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
