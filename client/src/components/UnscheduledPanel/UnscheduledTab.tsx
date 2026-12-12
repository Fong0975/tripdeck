import { useDroppable } from '@dnd-kit/core';

import {
  DRAWER_TAB_BUTTON_CLASS,
  DRAWER_TAB_TONE,
} from '@/components/ui/drawerTabStyles';
import VerticalLabel from '@/components/ui/VerticalLabel';
import { UNSCHEDULED_TAB_DROPPABLE_ID } from '@/utils/dndIds';

interface Props {
  /** Number of unscheduled attractions, shown under the label. */
  count: number;
  /** Id of the panel this tab brings back. */
  controlsId: string;
  onToggle: () => void;
  /**
   * The list is shown: the tab turns into a plain, highlighted label with no
   * toggle behaviour.
   */
  alwaysOpen?: boolean;
  /**
   * A dragged card is over the unscheduled area (the list or this tab), so the
   * tab is outlined to match the list and pulled over the list's edge so the
   * two outlines read as one shape.
   */
  highlighted?: boolean;
  /** Size and placement classes of the tab's touch area. */
  className: string;
}

/**
 * The tab on the right edge of the unscheduled column on large screens: a
 * plain label while the list is shown (see `alwaysOpen`), otherwise the
 * button that brings the list back. It is also a drop target: releasing a
 * dragged attraction on it moves the attraction to the unscheduled list. The
 * drop area is a transparent strip larger than the visible tab (it lets
 * touches through), so it is easy to hit with a finger.
 */
export default function UnscheduledTab({
  count,
  controlsId,
  onToggle,
  alwaysOpen = false,
  highlighted = false,
  className,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: UNSCHEDULED_TAB_DROPPABLE_ID,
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
        aria-expanded={alwaysOpen ? undefined : false}
        aria-controls={alwaysOpen ? undefined : controlsId}
        aria-label={alwaysOpen ? '景點' : '展開景點'}
        className={`${DRAWER_TAB_BUTTON_CLASS} pointer-coarse:min-w-10 ${
          /* v8 ignore next 3 -- isOver drag-over styling requires simulating an active dnd-kit drag state */
          isOver || highlighted
            ? `border-primary bg-card text-primary ${alwaysOpen ? 'relative z-10 -ml-px' : ''}`
            : alwaysOpen
              ? DRAWER_TAB_TONE.selected
              : DRAWER_TAB_TONE.idle
        }`}
      >
        <VerticalLabel>景點</VerticalLabel>
        <span className='text-xs font-semibold'>{count}</span>
      </button>
    </div>
  );
}
