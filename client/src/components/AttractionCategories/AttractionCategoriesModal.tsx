import type { AttractionCategory } from '@tripdeck/shared';
import { useState } from 'react';

import ConfirmDialog from '@/components/ui/ConfirmDialog';
import LoadingIndicator from '@/components/ui/LoadingIndicator';
import Modal from '@/components/ui/Modal';
import RetryableError from '@/components/ui/RetryableError';

import { useAttractionCategoryList } from './AttractionCategoriesContext';
import AttractionCategoryRow from './AttractionCategoryRow';
import CategoryForm from './CategoryForm';
import { useAttractionCategories } from './useAttractionCategories';

interface Props {
  onClose: () => void;
}

/**
 * Modal for managing the attraction categories shared by every trip: add,
 * rename, change the emoji, reorder and delete.
 */
export default function AttractionCategoriesModal({ onClose }: Props) {
  const {
    categories,
    loadError,
    reload,
    addCategory,
    saveCategory,
    removeCategory,
    moveCategory,
  } = useAttractionCategories();
  const { reload: reloadCategoryList } = useAttractionCategoryList();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<AttractionCategory | null>(null);

  const handleClose = () => {
    onClose();
    void reloadCategoryList();
  };

  const handleSave = async (id: number, name: string, emoji: string) => {
    const saved = await saveCategory(id, name, emoji);
    if (saved) {
      setEditingId(null);
    }
    return saved;
  };

  const handleConfirmDelete = async () => {
    const target = deleting;
    setDeleting(null);
    if (target) {
      await removeCategory(target.id);
    }
  };

  const renderBody = () => {
    if (!categories) {
      return loadError ? (
        <RetryableError
          message='載入景點分類失敗，請稍後再試'
          onRetry={() => void reload()}
        />
      ) : (
        <LoadingIndicator />
      );
    }

    const namesExcept = (id?: number) =>
      categories.filter(c => c.id !== id).map(c => c.name);

    return (
      <div className='space-y-5'>
        <p className='text-sm text-muted-foreground'>
          景點分類為所有旅程共用。刪除分類後，原本屬於該分類的景點會變為未分類。
        </p>
        <CategoryForm
          label='新增分類'
          submitLabel='新增'
          otherNames={namesExcept()}
          onSubmit={addCategory}
        />
        {categories.length === 0 ? (
          <p className='py-4 text-center text-sm text-muted-foreground'>
            尚未建立任何分類。
          </p>
        ) : (
          <ul className='space-y-2'>
            {categories.map((category, index) =>
              category.id === editingId ? (
                <li
                  key={category.id}
                  className='rounded-xl border border-primary px-3 py-2'
                >
                  <CategoryForm
                    label={`編輯分類 ${category.name}`}
                    submitLabel='儲存'
                    initial={category}
                    otherNames={namesExcept(category.id)}
                    onSubmit={(name, emoji) =>
                      handleSave(category.id, name, emoji)
                    }
                    onCancel={() => setEditingId(null)}
                  />
                </li>
              ) : (
                <AttractionCategoryRow
                  key={category.id}
                  category={category}
                  isFirst={index === 0}
                  isLast={index === categories.length - 1}
                  onEdit={() => setEditingId(category.id)}
                  onMove={direction =>
                    void moveCategory(category.id, direction)
                  }
                  onDelete={() => setDeleting(category)}
                />
              ),
            )}
          </ul>
        )}
      </div>
    );
  };

  return (
    <>
      <Modal title='景點分類' onClose={handleClose} maxWidth='max-w-lg'>
        {renderBody()}
      </Modal>
      {deleting && (
        <ConfirmDialog
          title={`刪除「${deleting.name}」？`}
          message='屬於此分類的景點會變為未分類，景點本身不會被刪除。'
          confirmLabel='刪除'
          onCancel={() => setDeleting(null)}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}
    </>
  );
}
