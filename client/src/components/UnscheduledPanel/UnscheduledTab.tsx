import { useDroppable } from '@dnd-kit/core';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';

import {
  DRAWER_TAB_BUTTON_CLASS,
  DRAWER_TAB_TONE,
} from '@/components/ui/drawerTabStyles';
import VerticalLabel from '@/components/ui/VerticalLabel';
import { UNSCHEDULED_TAB_DROPPABLE_ID } from '@/utils/dndIds';

interface Props {
  /** Number of unscheduled attractions, shown under the label. */
  count: number;
  /** Id of the drawer this tab opens and closes. */
  controlsId: string;
  expanded: boolean;
  onToggle: () => void;
  /** Stops the tab from accepting drops, e.g. while the drawer is open. */
  dropDisabled: boolean;
  /**
   * The list is always shown (large screens): the tab turns into a plain,
   * highlighted label with no toggle behaviour.
   */
  alwaysOpen?: boolean;
  /** Whether the chevrons are shown; hide them when the tab does not expand or collapse anything. */
  showChevrons?: boolean;
  /**
   * A dragged card is over the unscheduled area (the list or this tab), so the
   * tab is outlined to match the list. On large screens it is also pulled over
   * the list's edge so the two outlines read as one shape.
   */
  highlighted?: boolean;
  /** Size and placement classes of the tab's touch area. */
  className: string;
}

/**
 * The tab on the right edge of the unscheduled list. On small screens it
 * stays visible when the drawer is collapsed (at the left screen edge) and
 * when it is open, and toggles the drawer; on large screens it is a plain
 * label (see `alwaysOpen`). It is also a drop target: releasing a dragged
 * attraction on it moves the attraction to the unscheduled list. The drop
 * area is a transparent strip larger than the visible tab (it lets touches
 * through), so it is easy to hit with a finger.
 */
export default function UnscheduledTab({
  count,
  controlsId,
  expanded,
  onToggle,
  dropDisabled,
  alwaysOpen = false,
  showChevrons = true,
  highlighted = false,
  className,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: UNSCHEDULED_TAB_DROPPABLE_ID,
    disabled: dropDisabled,
  });

  return (
    <div
      ref={setNodeRef}
      className={`pointer-events-none flex w-14 shrink-0 items-center ${className}`}
    >
      <button
        type='button'
        onClick={onToggle}
        disabled={alwaysOpen}
        aria-expanded={alwaysOpen ? undefined : expanded}
        aria-controls={alwaysOpen ? undefined : controlsId}
        aria-label={
          alwaysOpen
            ? '未排程景點'
            : expanded
              ? '收合未排程景點'
              : '展開未排程景點'
        }
        // The expanded tab sits against the clipped right edge, so the wider
        // touch size has to grow leftwards.
        className={`${DRAWER_TAB_BUTTON_CLASS} pointer-coarse:min-w-10 ${
          expanded ? 'pointer-coarse:-ml-1' : ''
        } ${
          /* v8 ignore next 3 -- isOver drag-over styling requires simulating an active dnd-kit drag state */
          isOver || highlighted
            ? `border-primary bg-card text-primary ${alwaysOpen ? 'relative z-10 -ml-px' : ''}`
            : alwaysOpen
              ? DRAWER_TAB_TONE.selected
              : DRAWER_TAB_TONE.idle
        }`}
      >
        {!alwaysOpen &&
          showChevrons &&
          (expanded ? <ChevronsLeft size={18} /> : <ChevronsRight size={18} />)}
        <VerticalLabel>未排程景點</VerticalLabel>
        <span className='text-xs font-semibold'>{count}</span>
      </button>
    </div>
  );
}
