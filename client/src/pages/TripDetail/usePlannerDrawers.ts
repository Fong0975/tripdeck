import { useCallback, useState } from 'react';

/** A view of the whole trip that can be shown beside or over the planner. */
export type SideView = 'timeline' | 'map';

type DrawerName = 'unscheduled' | SideView;

/** What the planner's side panels currently show. */
export interface PlannerDrawers {
  /** Small screens: the unscheduled drawer is slid open. */
  unscheduledOpen: boolean;
  /** The trip view being shown in any form (column, overlay or full screen). */
  sideView: SideView | null;
  /** The shown trip view covers the whole planner body or screen. */
  sideViewFull: boolean;
  toggleUnscheduled: () => void;
  toggleSideView: (view: SideView) => void;
  closeAll: () => void;
}

/**
 * State of the planner's side panels, only one of which is shown at a time.
 *
 * Small screens: the unscheduled list is a drawer and the trip views (timeline
 * or map) are full screen; toggling one closes the others.
 *
 * Large screens: the unscheduled list is always the default. Opening a trip
 * view (timeline or map) swaps it into the unscheduled column; toggling the
 * same view again expands it over the whole planner body, and once more
 * shrinks it back to the column. Switching to the other view starts over as a
 * column. Toggling the unscheduled list brings it back.
 *
 * @param isDesktop - Whether the large-screen layout is active.
 */
export function usePlannerDrawers(isDesktop: boolean): PlannerDrawers {
  const [open, setOpen] = useState<DrawerName | null>(null);
  const [expanded, setExpanded] = useState(false);

  const closeAll = useCallback(() => {
    setOpen(null);
    setExpanded(false);
  }, []);

  const toggleUnscheduled = useCallback(() => {
    setExpanded(false);
    setOpen(current =>
      isDesktop || current === 'unscheduled' ? null : 'unscheduled',
    );
  }, [isDesktop]);

  const toggleSideView = useCallback(
    (view: SideView) => {
      if (open !== view) {
        setExpanded(false);
        setOpen(view);
      } else if (isDesktop) {
        setExpanded(current => !current);
      } else {
        setOpen(null);
      }
    },
    [isDesktop, open],
  );

  const sideView = open === 'unscheduled' ? null : open;

  return {
    unscheduledOpen: open === 'unscheduled',
    sideView,
    sideViewFull: sideView !== null && (!isDesktop || expanded),
    toggleUnscheduled,
    toggleSideView,
    closeAll,
  };
}
