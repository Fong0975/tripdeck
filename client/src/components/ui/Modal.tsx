import { X } from 'lucide-react';
import { type ReactNode, useId } from 'react';

import ModalOverlay from './ModalOverlay';

interface Props {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  /** Tailwind max-width class for the modal panel. Defaults to 'max-w-md'. */
  maxWidth?: string;
}

/**
 * Shared modal shell: full-screen overlay + centered panel with a title bar
 * and close button. Closes on overlay click and on Escape (only while it is
 * the top-most open dialog). The panel is exposed to assistive technology as a
 * modal dialog labelled by its title.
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
    <ModalOverlay onClose={onClose} backdropClassName='backdrop-blur-xs'>
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby={titleId}
        className={`relative flex max-h-[90dvh] w-full animate-slide-up flex-col border-border bg-card ${maxWidth} rounded-2xl border p-6 shadow-2xl`}
      >
        <div className='mb-5 flex shrink-0 items-center justify-between'>
          <h2 id={titleId} className='text-xl font-bold text-foreground'>
            {title}
          </h2>
          <button
            type='button'
            aria-label='關閉'
            onClick={onClose}
            className='rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground'
          >
            <X size={20} />
          </button>
        </div>

        {/* Bleeds into the panel padding so focus rings are not clipped. */}
        <div className='-mx-6 -mb-6 min-h-0 overflow-y-auto px-6 pt-1 pb-6'>
          {children}
        </div>
      </div>
    </ModalOverlay>
  );
}
