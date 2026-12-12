import { useId, type ReactNode } from 'react';

import Button from './Button';
import Dialog from './Dialog';

interface Props {
  title: string;
  message: ReactNode;
  cancelLabel?: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Generic destructive-action confirmation dialog.
 *
 * Rendered via a portal into `document.body` so its `fixed` overlay always
 * covers the full viewport, regardless of any ancestor with a `transform`
 * (e.g. a hover-animated card), which would otherwise clip/reposition it by
 * becoming its containing block. Click events still bubble through the React
 * tree as usual, so callers nesting this inside a clickable ancestor should
 * still stop propagation on it.
 *
 * Pressing Escape cancels the dialog. It joins the shared dialog stack, so
 * Escape only reaches this dialog and not a modal open underneath it.
 */
export default function ConfirmDialog({
  title,
  message,
  cancelLabel = '取消',
  confirmLabel = '確定',
  onCancel,
  onConfirm,
}: Props) {
  const titleId = useId();

  return (
    <Dialog
      portal
      role='alertdialog'
      labelledBy={titleId}
      onClose={onCancel}
      closeOnBackdrop={false}
      panelClassName='w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl'
    >
      <p id={titleId} className='font-semibold text-foreground'>
        {title}
      </p>
      <p className='mt-1 text-sm text-muted-foreground'>{message}</p>
      <div className='mt-5 flex items-center justify-end gap-3'>
        <Button variant='ghost' onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button variant='destructive' onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
