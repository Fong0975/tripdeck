import { FIELD_LIMITS } from '@tripdeck/shared';
import { Plus, Trash2 } from 'lucide-react';

import Button from '@/components/ui/Button';
import IconButton from '@/components/ui/IconButton';

import type { EditOccasion } from '../../shared/types';

interface Props {
  occasions: EditOccasion[];
  onUpdateName: (id: number, name: string) => void;
  onRemove: (id: number) => void;
  onAdd: () => void;
}

export default function OccasionEditList({
  occasions,
  onUpdateName,
  onRemove,
  onAdd,
}: Props) {
  return (
    <div className='shrink-0 border-b border-border px-5 py-4'>
      <h3 className='mb-2 text-sm font-semibold text-foreground'>時機</h3>
      <div className='flex flex-wrap items-center gap-2'>
        {occasions.map(occ => (
          <div
            key={occ.id}
            className='flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-1.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/50'
          >
            <input
              value={occ.name}
              maxLength={FIELD_LIMITS.name}
              /* v8 ignore next -- select-all-on-focus convenience UX, low risk */
              onFocus={e => e.target.select()}
              onChange={e => onUpdateName(occ.id, e.target.value)}
              className='w-28 min-w-0 bg-transparent text-base text-foreground focus:outline-hidden pointer-coarse:-my-1.5 pointer-coarse:min-h-10'
              aria-label='時機名稱'
              placeholder='時機名稱'
            />
            <IconButton
              label='刪除時機'
              tone='danger'
              size='xs'
              onClick={() => onRemove(occ.id)}
              disabled={occasions.length <= 1}
              className='pointer-coarse:-my-1.5'
            >
              <Trash2 size={15} />
            </IconButton>
          </div>
        ))}
        <Button variant='dashed' onClick={onAdd}>
          <Plus size={14} />
          新增時機
        </Button>
      </div>
    </div>
  );
}
