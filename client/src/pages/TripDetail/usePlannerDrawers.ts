import { useCallback, useState } from 'react';

type DrawerName = 'unscheduled' | 'timeline';

/** What the planner's side panels currently show. */
export interface PlannerDrawers {
  /** Small screens: the unscheduled drawer is slid open. */
  unscheduledOpen: boolean;
  /** The timeline is shown in any form (column, or drawer over the planner). */
  timelineOpen: boolean;
  /** Large screens: the timeline replaces the unscheduled list in its column. */
  timelineInColumn: boolean;
  /** The timeline is a drawer covering the whole planner body. */
  timelineOverlay: boolean;
  toggleUnscheduled: () => void;
  toggleTimeline: () => void;
  closeAll: () => void;
}

/**
 * State of the planner's two side panels, which are never shown together.
 *
 * Small screens: each is a drawer; toggling one closes the other.
 *
 * Large screens: the unscheduled list is always the default. Opening the
 * timeline swaps it into the unscheduled column; toggling the timeline again
 * expands it into a drawer covering the whole planner body, and once more
 * shrinks it back to the column. Toggling the unscheduled list brings it
 * back.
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

  const toggleTimeline = useCallback(() => {
    if (open !== 'timeline') {
      setExpanded(false);
      setOpen('timeline');
    } else if (isDesktop) {
      setExpanded(current => !current);
    } else {
      setOpen(null);
    }
  }, [isDesktop, open]);

  const timelineOpen = open === 'timeline';
  const timelineOverlay = timelineOpen && (!isDesktop || expanded);

  return {
    unscheduledOpen: open === 'unscheduled',
    timelineOpen,
    timelineInColumn: timelineOpen && !timelineOverlay,
    timelineOverlay,
    toggleUnscheduled,
    toggleTimeline,
    closeAll,
  };
}
