import type { UniqueIdentifier } from '@dnd-kit/core';
import { useCallback, useEffect, useRef } from 'react';

import { isTabDroppableId } from '@/utils/dndIds';

/** How long a dragged card has to rest on a tab before it opens. */
export const HOVER_OPEN_DELAY_MS = 600;

/**
 * Spring-loaded tabs: opens a tab once a dragged card has rested on it. A tab
 * opens once per visit; leaving it and coming back counts again.
 *
 * @param onOpen - Called with the droppable id of the tab rested on.
 * @returns `hover`, to call with the droppable currently dragged over, and
 * `cancel`, to call when the drag ends.
 */
export function useDragHoverOpen(onOpen: (tabId: UniqueIdentifier) => void) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hovered = useRef<UniqueIdentifier | undefined>(undefined);
  // The timer must run the callback of the latest render, not of the one it
  // was started in.
  const latestOnOpen = useRef(onOpen);
  useEffect(() => {
    latestOnOpen.current = onOpen;
  });

  const cancel = useCallback(() => {
    clearTimeout(timer.current);
    hovered.current = undefined;
  }, []);

  const hover = useCallback(
    (overId: UniqueIdentifier | undefined) => {
      if (overId === hovered.current) {
        return;
      }
      cancel();
      if (overId === undefined || !isTabDroppableId(overId)) {
        return;
      }
      hovered.current = overId;
      timer.current = setTimeout(
        () => latestOnOpen.current(overId),
        HOVER_OPEN_DELAY_MS,
      );
    },
    [cancel],
  );

  useEffect(() => cancel, [cancel]);

  return { hover, cancel };
}
