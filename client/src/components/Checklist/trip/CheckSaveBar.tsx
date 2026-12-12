import { Check, X } from 'lucide-react';

import Button from '@/components/ui/Button';

interface Props {
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
}

export default function CheckSaveBar({ saving, onSave, onDiscard }: Props) {
  return (
    <div className='fixed right-6 bottom-6 z-40 flex items-center gap-3 rounded-2xl border border-border bg-card px-5 py-3 shadow-xl'>
      <span className='text-sm text-muted-foreground'>有未儲存的變更</span>
      <Button variant='ghost' size='sm' onClick={onDiscard} disabled={saving}>
        <X size={14} />
        放棄
      </Button>
      <Button size='sm' onClick={onSave} disabled={saving}>
        <Check size={14} />
        {saving ? '儲存中…' : '儲存'}
      </Button>
    </div>
  );
}
