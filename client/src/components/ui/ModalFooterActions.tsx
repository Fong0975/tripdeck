import Button from './Button';

interface Props {
  onCancel: () => void;
  cancelLabel?: string;
  submitLabel?: string;
  disabled?: boolean;
  /** True while the form's submit action is in flight; disables the submit button and shows `submittingLabel`. */
  submitting?: boolean;
  submittingLabel?: string;
}

/** Shared cancel/submit button row for forms inside a {@link Modal}. */
export default function ModalFooterActions({
  onCancel,
  cancelLabel = '取消',
  submitLabel = '儲存',
  disabled = false,
  submitting = false,
  submittingLabel = '儲存中…',
}: Props) {
  return (
    <div className='flex gap-3 pt-2'>
      <Button variant='secondary' onClick={onCancel} className='flex-1'>
        {cancelLabel}
      </Button>
      <Button
        type='submit'
        disabled={disabled || submitting}
        className='flex-1'
      >
        {submitting ? submittingLabel : submitLabel}
      </Button>
    </div>
  );
}
