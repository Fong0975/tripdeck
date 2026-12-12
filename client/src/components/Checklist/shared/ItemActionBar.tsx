import { ArrowRightLeft, Trash2 } from 'lucide-react';

import IconButton from '@/components/ui/IconButton';

interface Props {
  onMove?: () => void;
  /** Disables the move button, e.g. for unsaved items or a single category. */
  moveDisabled?: boolean;
  onDelete: () => void;
}

/** Bottom-right action row of an editable checklist item. */
export default function ItemActionBar({
  onMove,
  moveDisabled = false,
  onDelete,
}: Props) {
  return (
    <div className='mt-3 flex items-center justify-end gap-1 border-t border-border pt-2'>
      {onMove && (
        <IconButton
          label='移動項目到其他分類'
          title='移動到其他分類'
          size='sm'
          onClick={onMove}
          disabled={moveDisabled}
          className='pointer-coarse:-my-2'
        >
          <ArrowRightLeft size={16} />
        </IconButton>
      )}
      <IconButton
        label='刪除項目'
        tone='danger'
        size='sm'
        onClick={onDelete}
        className='pointer-coarse:-my-2'
      >
        <Trash2 size={16} />
      </IconButton>
    </div>
  );
}
