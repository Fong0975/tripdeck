import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import SettingsMenu from './SettingsMenu';

function setupMenu() {
  const actions = {
    onManageCategories: vi.fn(),
    onOpenTemplate: vi.fn(),
    onImportExport: vi.fn(),
  };
  render(<SettingsMenu {...actions} />);
  return actions;
}

// The dropdown is shown by CSS (group-hover / group-focus-within), which
// jsdom does not evaluate, so these tests cover structure and behavior only.
describe('SettingsMenu', () => {
  it('renders a settings button that announces a menu', () => {
    setupMenu();

    expect(screen.getByRole('button', { name: '設定' })).toHaveAttribute(
      'aria-haspopup',
      'menu',
    );
  });

  it.each([
    { group: '清單管理', entries: ['景點分類', '行李清單模板'] },
    { group: '資料備份', entries: ['匯入 / 匯出'] },
  ])('lists $entries under $group', ({ group, entries }) => {
    setupMenu();

    const items = within(screen.getByRole('group', { name: group }))
      .getAllByRole('menuitem')
      .map(item => item.textContent);
    expect(items).toEqual(entries);
  });

  it.each([
    { entry: '景點分類', action: 'onManageCategories' as const },
    { entry: '行李清單模板', action: 'onOpenTemplate' as const },
    { entry: '匯入 / 匯出', action: 'onImportExport' as const },
  ])('calls $action once when $entry is chosen', async ({ entry, action }) => {
    const user = userEvent.setup();
    const actions = setupMenu();

    await user.click(screen.getByRole('menuitem', { name: entry }));

    expect(actions[action]).toHaveBeenCalledTimes(1);
  });

  it('releases focus after a choice so the dropdown closes', async () => {
    const user = userEvent.setup();
    setupMenu();
    const entry = screen.getByRole('menuitem', { name: '匯入 / 匯出' });

    await user.click(entry);

    expect(entry).not.toHaveFocus();
  });
});
