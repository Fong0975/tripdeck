import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addAttractionCategory,
  deleteAttractionCategory,
  getAttractionCategories,
  reorderAttractionCategories,
  updateAttractionCategory,
} from '@/utils/storage';

import AttractionCategoriesModal from './AttractionCategoriesModal';

vi.mock('@/utils/storage');
vi.mock('@/components/ui/toast');

const stored = [
  { id: 1, name: '景點', emoji: '📍', sortOrder: 0 },
  { id: 2, name: '餐廳', emoji: '🍽️', sortOrder: 1 },
];

async function renderLoaded(categories = stored) {
  vi.mocked(getAttractionCategories).mockResolvedValue(categories);
  const user = userEvent.setup();
  const onClose = vi.fn();
  render(<AttractionCategoriesModal onClose={onClose} />);
  await waitFor(() =>
    expect(screen.queryByText('載入中…')).not.toBeInTheDocument(),
  );
  return { user, onClose };
}

const addForm = () => within(screen.getByRole('form', { name: '新增分類' }));

beforeEach(() => {
  vi.mocked(addAttractionCategory).mockResolvedValue(stored[0]);
  vi.mocked(updateAttractionCategory).mockResolvedValue(stored[0]);
  vi.mocked(deleteAttractionCategory).mockResolvedValue();
  vi.mocked(reorderAttractionCategories).mockResolvedValue();
});

describe('AttractionCategoriesModal', () => {
  it('is a dialog named 景點分類 listing the categories', async () => {
    await renderLoaded();

    expect(screen.getByRole('dialog')).toHaveAccessibleName('景點分類');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('shows a retryable error when loading fails', async () => {
    vi.mocked(getAttractionCategories).mockRejectedValueOnce(new Error('x'));
    const user = userEvent.setup();
    render(<AttractionCategoriesModal onClose={vi.fn()} />);
    await screen.findByText('載入景點分類失敗，請稍後再試');
    vi.mocked(getAttractionCategories).mockResolvedValue(stored);

    await user.click(screen.getByRole('button', { name: '重試' }));

    expect(await screen.findByText('餐廳')).toBeInTheDocument();
  });

  it('shows an empty hint without categories', async () => {
    await renderLoaded([]);

    expect(screen.getByText('尚未建立任何分類。')).toBeInTheDocument();
  });

  it('closes through the close button', async () => {
    const { user, onClose } = await renderLoaded();

    await user.click(screen.getByRole('button', { name: '關閉' }));

    expect(onClose).toHaveBeenCalled();
  });

  it('adds a category with a quick-picked emoji and clears the form', async () => {
    const { user } = await renderLoaded();
    const nameInput = addForm().getByLabelText('分類名稱');

    await user.type(nameInput, ' 咖啡 ');
    await user.click(addForm().getByRole('button', { name: '使用 ☕' }));
    await user.click(addForm().getByRole('button', { name: '新增' }));

    await waitFor(() =>
      expect(addAttractionCategory).toHaveBeenCalledWith({
        name: '咖啡',
        emoji: '☕',
      }),
    );
    await waitFor(() => expect(nameInput).toHaveValue(''));
  });

  it('shows the validation error without calling the API', async () => {
    const { user } = await renderLoaded();

    await user.click(addForm().getByRole('button', { name: '新增' }));

    expect(screen.getByText('請輸入分類名稱')).toBeInTheDocument();
    expect(addAttractionCategory).not.toHaveBeenCalled();
  });

  it('renames a category, keeping its own name allowed', async () => {
    const { user } = await renderLoaded();
    await user.click(screen.getByRole('button', { name: '編輯 餐廳' }));
    const form = within(screen.getByRole('form', { name: '編輯分類 餐廳' }));

    await user.clear(form.getByLabelText('分類圖示'));
    await user.type(form.getByLabelText('分類圖示'), '🍜');
    await user.click(form.getByRole('button', { name: '儲存' }));

    await waitFor(() =>
      expect(updateAttractionCategory).toHaveBeenCalledWith(2, {
        name: '餐廳',
        emoji: '🍜',
      }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole('form', { name: '編輯分類 餐廳' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('leaves edit mode on cancel', async () => {
    const { user } = await renderLoaded();
    await user.click(screen.getByRole('button', { name: '編輯 餐廳' }));

    await user.click(screen.getByRole('button', { name: '取消' }));

    expect(
      screen.getByRole('button', { name: '編輯 餐廳' }),
    ).toBeInTheDocument();
    expect(updateAttractionCategory).not.toHaveBeenCalled();
  });

  it('reorders a category', async () => {
    const { user } = await renderLoaded();

    await user.click(screen.getByRole('button', { name: '下移 景點' }));

    await waitFor(() =>
      expect(reorderAttractionCategories).toHaveBeenCalledWith([2, 1]),
    );
  });

  it.each([
    { choice: '刪除', deletes: true },
    { choice: '取消', deletes: false },
  ])(
    'handles $choice in the delete confirmation',
    async ({ choice, deletes }) => {
      const { user } = await renderLoaded();
      await user.click(screen.getByRole('button', { name: '刪除 景點' }));

      await user.click(
        within(screen.getByRole('alertdialog')).getByRole('button', {
          name: choice,
        }),
      );

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(vi.mocked(deleteAttractionCategory).mock.calls.length > 0).toBe(
        deletes,
      );
    },
  );
});
