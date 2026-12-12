import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { ApiError } from '@/api/client';
import { showToast } from '@/components/ui/toast';
import {
  addAttractionCategory,
  deleteAttractionCategory,
  getAttractionCategories,
  reorderAttractionCategories,
  updateAttractionCategory,
} from '@/utils/storage';

import { useAttractionCategories } from './useAttractionCategories';

vi.mock('@/utils/storage');
vi.mock('@/components/ui/toast');

const stored = [
  { id: 1, name: '景點', emoji: '📍', sortOrder: 0 },
  { id: 2, name: '餐廳', emoji: '🍽️', sortOrder: 1 },
];

type Hook = ReturnType<typeof useAttractionCategories>;

async function renderLoaded() {
  const view = renderHook(() => useAttractionCategories());
  await waitFor(() => expect(view.result.current.categories).toEqual(stored));
  return view;
}

beforeEach(() => {
  vi.mocked(getAttractionCategories).mockResolvedValue(stored);
});

describe('useAttractionCategories', () => {
  it.each([
    {
      name: 'addCategory succeeds',
      api: addAttractionCategory,
      error: undefined,
      run: (hook: Hook) => hook.addCategory('咖啡', '☕'),
      args: [{ name: '咖啡', emoji: '☕' }],
      toast: ['success', '已新增分類。'],
    },
    {
      name: 'addCategory hits a duplicate name',
      api: addAttractionCategory,
      error: new ApiError('dup', undefined, 409),
      run: (hook: Hook) => hook.addCategory('餐廳', '☕'),
      args: [{ name: '餐廳', emoji: '☕' }],
      toast: ['error', '已有同名的分類'],
    },
    {
      name: 'saveCategory succeeds',
      api: updateAttractionCategory,
      error: undefined,
      run: (hook: Hook) => hook.saveCategory(2, '美食', '🍜'),
      args: [2, { name: '美食', emoji: '🍜' }],
      toast: ['success', '已更新分類。'],
    },
    {
      name: 'saveCategory fails',
      api: updateAttractionCategory,
      error: new Error('x'),
      run: (hook: Hook) => hook.saveCategory(2, '美食', '🍜'),
      args: [2, { name: '美食', emoji: '🍜' }],
      toast: ['error', '更新分類失敗，請稍後再試'],
    },
    {
      name: 'removeCategory succeeds',
      api: deleteAttractionCategory,
      error: undefined,
      run: (hook: Hook) => hook.removeCategory(1),
      args: [1],
      toast: ['success', '已刪除分類。'],
    },
    {
      name: 'removeCategory fails',
      api: deleteAttractionCategory,
      error: new Error('x'),
      run: (hook: Hook) => hook.removeCategory(1),
      args: [1],
      toast: ['error', '刪除分類失敗，請稍後再試'],
    },
  ])('$name', async ({ api, error, run, args, toast }) => {
    const request = api as unknown as Mock;
    if (error) {
      request.mockRejectedValue(error);
    } else {
      request.mockResolvedValue(undefined);
    }
    const { result } = await renderLoaded();
    vi.mocked(getAttractionCategories).mockClear();

    let outcome: boolean | undefined;
    await act(async () => {
      outcome = await run(result.current);
    });

    expect(api).toHaveBeenCalledWith(...args);
    expect(outcome).toBe(!error);
    expect(showToast).toHaveBeenCalledWith(...toast);
    expect(getAttractionCategories).toHaveBeenCalledTimes(error ? 0 : 1);
  });

  describe('moveCategory', () => {
    it('shows the new order at once and saves it', async () => {
      vi.mocked(reorderAttractionCategories).mockResolvedValue();
      const { result } = await renderLoaded();

      await act(() => result.current.moveCategory(1, 1));

      expect(result.current.categories?.map(c => c.id)).toEqual([2, 1]);
      expect(reorderAttractionCategories).toHaveBeenCalledWith([2, 1]);
    });

    it('ignores a move past the end', async () => {
      const { result } = await renderLoaded();

      await act(() => result.current.moveCategory(1, -1));

      expect(reorderAttractionCategories).not.toHaveBeenCalled();
    });

    it('reloads the stored order and toasts when saving fails', async () => {
      vi.mocked(reorderAttractionCategories).mockRejectedValue(new Error('x'));
      const { result } = await renderLoaded();

      await act(() => result.current.moveCategory(1, 1));

      expect(showToast).toHaveBeenCalledWith(
        'error',
        '調整分類順序失敗，請稍後再試',
      );
      expect(result.current.categories).toEqual(stored);
    });
  });
});
