import { X } from 'lucide-react';
import { type ReactNode, useId } from 'react';

import Dialog from './Dialog';
import IconButton from './IconButton';

interface Props {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  /** Tailwind max-width class for the modal panel. Defaults to 'max-w-md'. */
  maxWidth?: string;
}

/**
 * A {@link Dialog} with a title bar and close button, closing on overlay click
 * and Escape.
 *
 * The panel never exceeds the visible viewport: the body scrolls while the
 * title bar and close button stay in place.
 */
export default function Modal({
  title,
  onClose,
  children,
  maxWidth = 'max-w-md',
}: Props) {
  const titleId = useId();

  return (
    <Dialog
      onClose={onClose}
      backdropClassName='backdrop-blur-xs'
      labelledBy={titleId}
      panelClassName={`flex max-h-[90dvh] w-full animate-slide-up flex-col border-border bg-card ${maxWidth} rounded-2xl border p-6 shadow-2xl`}
    >
      <div className='mb-5 flex shrink-0 items-center justify-between'>
        <h2 id={titleId} className='text-xl font-bold text-foreground'>
          {title}
        </h2>
        <IconButton label='關閉' onClick={onClose}>
          <X size={20} />
        </IconButton>
      </div>

      {/* Bleeds into the panel padding so focus rings are not clipped. */}
      <div className='-mx-6 -mb-6 min-h-0 overflow-y-auto px-6 pt-1 pb-6'>
        {children}
      </div>
    </Dialog>
  );
}
