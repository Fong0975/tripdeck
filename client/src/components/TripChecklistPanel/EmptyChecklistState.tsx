import { Loader2, Luggage, Plus, RefreshCw } from 'lucide-react';

import Button from '@/components/ui/Button';

interface Props {
  syncing: boolean;
  onSyncTemplate: () => void;
  onEdit: () => void;
}

/**
 * Shown when a trip checklist has no categories: offers copying the global
 * template or building the checklist by hand. The sync button disappears by
 * itself once the checklist has data, because this view is no longer rendered.
 */
export default function EmptyChecklistState({
  syncing,
  onSyncTemplate,
  onEdit,
}: Props) {
  return (
    <div className='flex flex-1 items-center justify-center py-24 text-center'>
      <div>
        <Luggage
          size={40}
          strokeWidth={1.5}
          aria-hidden
          className='mx-auto mb-3 text-muted-foreground'
        />
        <p className='mb-4 text-sm text-muted-foreground'>
          此行程尚無行李清單，可從範本同步，或自行建立。
        </p>
        <div className='flex items-center justify-center gap-2'>
          <Button size='sm' onClick={onSyncTemplate} disabled={syncing}>
            {syncing ? (
              <Loader2 size={12} className='animate-spin' />
            ) : (
              <RefreshCw size={12} />
            )}
            {syncing ? '同步中…' : '從範本同步'}
          </Button>
          <Button
            variant='dashed'
            size='sm'
            onClick={onEdit}
            disabled={syncing}
          >
            <Plus size={12} />
            編輯清單
          </Button>
        </div>
      </div>
    </div>
  );
}
