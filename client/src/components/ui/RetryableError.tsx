import Button from './Button';
import StatusMessage from './StatusMessage';

interface Props {
  /** The error text shown above the retry button. */
  message: string;
  onRetry: () => void;
  /** Layout classes for the centering container (sizing, padding, background). */
  className?: string;
}

/**
 * A centered load-failure state: an error {@link StatusMessage} plus a
 * "重試" button, used in place of a loading indicator once a fetch fails so
 * the user isn't left on an endless spinner.
 */
export default function RetryableError({
  message,
  onRetry,
  className = '',
}: Props) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-4 ${className}`}
    >
      <StatusMessage variant='error'>{message}</StatusMessage>
      <Button onClick={onRetry}>重試</Button>
    </div>
  );
}
