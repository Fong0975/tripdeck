import type { ComponentProps, ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { useDialogFocus } from '@/hooks/useDialogFocus';

import ModalOverlay from './ModalOverlay';

interface Props extends Omit<ComponentProps<typeof ModalOverlay>, 'children'> {
  /** Use `alertdialog` for confirmations that interrupt the user. */
  role?: 'dialog' | 'alertdialog';
  /** Id of the element naming the dialog. */
  labelledBy: string;
  /** Classes of the dialog panel. */
  panelClassName: string;
  /** Renders into `document.body`, escaping transformed ancestors. */
  portal?: boolean;
  children: ReactNode;
}

/**
 * The shared dialog shell: an overlay plus a panel that is announced as a modal
 * dialog, keeps keyboard focus inside and closes on Escape.
 */
export default function Dialog({
  role = 'dialog',
  labelledBy,
  panelClassName,
  portal = false,
  children,
  ...overlayProps
}: Props) {
  const panelRef = useDialogFocus<HTMLDivElement>();

  const dialog = (
    <ModalOverlay {...overlayProps}>
      <div
        ref={panelRef}
        role={role}
        aria-modal='true'
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`relative focus:outline-hidden ${panelClassName}`}
      >
        {children}
      </div>
    </ModalOverlay>
  );

  return portal ? createPortal(dialog, document.body) : dialog;
}
