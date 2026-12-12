import { Pencil, Trash2 } from 'lucide-react';

import Button from '@/components/ui/Button';
import type { ChecklistCategory } from '@/types';

import ItemCard from './ItemCard';

interface Props {
  category: ChecklistCategory;
  onEdit: () => void;
  onDelete: () => void;
}

/**
 * Read-only detail pane for one template category: a header with its name,
 * item count and edit/delete actions, followed by its items as cards.
 */
export default function CategoryDetail({ category, onEdit, onDelete }: Props) {
  return (
    <>
      <div className='flex flex-wrap items-center gap-3 border-b border-border px-5 py-4'>
        <div className='min-w-0 flex-1'>
          <h3 className='truncate text-lg font-bold text-foreground'>
            {category.name}
          </h3>
          <p className='text-sm text-muted-foreground'>
            共 {category.items.length} 項物品
          </p>
        </div>
        <Button onClick={onEdit}>
          <Pencil size={15} />
          編輯
        </Button>
        <Button variant='destructive-outline' onClick={onDelete}>
          <Trash2 size={15} />
          刪除
        </Button>
      </div>

      <div className='flex-1 overflow-y-auto overscroll-contain px-5 py-4'>
        {category.items.length === 0 ? (
          <p className='py-10 text-center text-sm text-muted-foreground'>
            尚無項目，點擊「編輯」開始新增。
          </p>
        ) : (
          <ul className='mx-auto max-w-3xl space-y-3'>
            {category.items.map(item => (
              <ItemCard key={item.id} item={item} />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
