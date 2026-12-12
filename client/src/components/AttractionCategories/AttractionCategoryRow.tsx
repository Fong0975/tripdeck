import type { AttractionCategory } from '@tripdeck/shared';
import { Pencil } from 'lucide-react';

import IconButton from '@/components/ui/IconButton';
import ReorderDeleteButtons from '@/components/ui/ReorderDeleteButtons';

interface Props {
  category: AttractionCategory;
  isFirst: boolean;
  isLast: boolean;
  onEdit: () => void;
  onMove: (direction: -1 | 1) => void;
  onDelete: () => void;
}

/** One category with its edit, order and delete buttons. */
export default function AttractionCategoryRow({
  category,
  isFirst,
  isLast,
  onEdit,
  onMove,
  onDelete,
}: Props) {
  return (
    <li className='flex items-center gap-2 rounded-xl border border-border px-3 py-2'>
      <span aria-hidden className='shrink-0'>
        {category.emoji}
      </span>
      <span className='min-w-0 flex-1 truncate font-medium text-foreground'>
        {category.name}
      </span>
      <IconButton
        label={`編輯 ${category.name}`}
        size='sm'
        onClick={onEdit}
        className='pointer-coarse:-my-2'
      >
        <Pencil size={14} />
      </IconButton>
      <ReorderDeleteButtons
        name={category.name}
        isFirst={isFirst}
        isLast={isLast}
        onMove={onMove}
        onDelete={onDelete}
      />
    </li>
  );
}
