import { X } from 'lucide-react';
import { type ReactNode, useId } from 'react';

import Dialog from './Dialog';
import IconButton from './IconButton';

interface Props {
  title: ReactNode;
  onClose: () => void;
  /** Fills the space under the title bar as a flex column. */
  children: ReactNode;
}

/**
 * A {@link Dialog} covering the whole screen, inside the device's safe areas,
 * with a title bar and close button. Closes on the button and on Escape.
 */
export default function FullScreenModal({ title, onClose, children }: Props) {
  const titleId = useId();

  return (
    <Dialog
      portal
      padded={false}
      onClose={onClose}
      labelledBy={titleId}
      panelClassName='flex size-full animate-slide-up flex-col overflow-hidden bg-card pt-[env(safe-area-inset-top,0px)] pr-[env(safe-area-inset-right,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)]'
    >
      <div className='flex shrink-0 items-center justify-between px-5 pt-3 short:pt-1'>
        <h2
          id={titleId}
          className='text-xl font-bold text-foreground short:text-base'
        >
          {title}
        </h2>
        <IconButton label='關閉' onClick={onClose}>
          <X size={20} />
        </IconButton>
      </div>

      <div className='flex min-h-0 flex-1 flex-col'>{children}</div>
    </Dialog>
  );
}
