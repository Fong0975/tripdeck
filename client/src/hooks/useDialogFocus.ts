import { useEffect, useRef, useState, type RefObject } from 'react';

import { useTopLayerKeydown } from './useTopLayerKeydown';

// File inputs are excluded because every one in the app is visually hidden.
const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled):not([type="file"]), select:not(:disabled), textarea:not(:disabled), [tabindex]';

function focusableIn(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    element => element.tabIndex >= 0 && !element.closest('[inert]'),
  );
}

/**
 * Keyboard focus handling of a modal dialog: focus moves into the panel when it
 * opens, Tab cycles within it while it is the top-most dialog, and focus
 * returns to where it was when it closes.
 *
 * The panel itself is focused rather than its first field, so that opening a
 * dialog does not pop up the on-screen keyboard.
 *
 * @returns The ref to attach to the dialog panel, which needs `tabIndex={-1}`.
 */
export function useDialogFocus<T extends HTMLElement>(): RefObject<T | null> {
  const panelRef = useRef<T>(null);
  // Read during the first render, before an `autoFocus` child takes over.
  const [opener] = useState(() => document.activeElement);

  useEffect(() => {
    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) {
      panel.focus();
    }
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus();
      }
    };
  }, [opener]);

  useTopLayerKeydown('Tab', e => {
    const panel = panelRef.current;
    if (!panel) {
      return;
    }
    const active = document.activeElement;
    const inside = panel.contains(active);
    // Focus inside a popover rendered outside the panel is left alone.
    if (!inside && active !== document.body) {
      return;
    }

    const items = focusableIn(panel);
    const first = items[0];
    const last = items[items.length - 1];
    const edge = e.shiftKey ? first : last;
    if (inside && active !== edge && !(e.shiftKey && active === panel)) {
      return;
    }
    e.preventDefault();
    (e.shiftKey ? last : first)?.focus();
  });

  return panelRef;
}
