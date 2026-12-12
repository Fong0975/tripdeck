import { ApiError } from '@/api/client';
import { moveByStep } from '@/components/Checklist/shared/editStateUpdaters';
import { showToast } from '@/components/ui/toast';
import { useLoadedData } from '@/hooks/useLoadedData';
import {
  addAttractionCategory,
  deleteAttractionCategory,
  getAttractionCategories,
  reorderAttractionCategories,
  updateAttractionCategory,
} from '@/utils/storage';

/**
 * Loads the attraction categories for management and exposes the mutations.
 * Each mutation reloads afterwards and reports its outcome with a toast.
 *
 * @returns `categories` (null until the first load succeeds), `loadError`,
 *   `reload`, and the mutations: `addCategory`, `saveCategory` and
 *   `removeCategory` resolve to whether they succeeded, and `moveCategory`
 *   shows the new order immediately and saves it, reloading the stored order
 *   if saving fails.
 */
export function useAttractionCategories() {
  const {
    data: categories,
    setData: setCategories,
    loadError,
    reload,
  } = useLoadedData(getAttractionCategories);

  const mutate = async (
    action: () => Promise<unknown>,
    successMessage: string,
    failureMessage: string,
  ): Promise<boolean> => {
    try {
      await action();
      await reload();
      showToast('success', successMessage);
      return true;
    } catch (err) {
      const duplicate = err instanceof ApiError && err.status === 409;
      showToast('error', duplicate ? '已有同名的分類' : failureMessage);
      return false;
    }
  };

  const addCategory = (name: string, emoji: string) =>
    mutate(
      () => addAttractionCategory({ name, emoji }),
      '已新增分類。',
      '新增分類失敗，請稍後再試',
    );

  const saveCategory = (categoryId: number, name: string, emoji: string) =>
    mutate(
      () => updateAttractionCategory(categoryId, { name, emoji }),
      '已更新分類。',
      '更新分類失敗，請稍後再試',
    );

  const removeCategory = (categoryId: number) =>
    mutate(
      () => deleteAttractionCategory(categoryId),
      '已刪除分類。',
      '刪除分類失敗，請稍後再試',
    );

  const moveCategory = async (categoryId: number, direction: -1 | 1) => {
    const moved = categories && moveByStep(categories, categoryId, direction);
    if (!moved) {
      return;
    }
    setCategories(moved);
    try {
      await reorderAttractionCategories(moved.map(category => category.id));
    } catch {
      showToast('error', '調整分類順序失敗，請稍後再試');
      await reload();
    }
  };

  return {
    categories,
    loadError,
    reload,
    addCategory,
    saveCategory,
    removeCategory,
    moveCategory,
  };
}
