import { useDroppable } from '@dnd-kit/core';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';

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
}

/**
 * The tab on the right edge of the unscheduled drawer on small screens. It
 * stays visible when the drawer is collapsed (at the left screen edge) and
 * when it is open, and toggles the drawer. It is also a drop target:
 * releasing a dragged attraction on it moves the attraction to the
 * unscheduled list. The drop area is a transparent strip larger than the visible tab (it lets touches
 * through), so it is easy to hit with a finger.
 */
export default function UnscheduledTab({
  count,
  controlsId,
  expanded,
  onToggle,
  dropDisabled,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: UNSCHEDULED_TAB_DROPPABLE_ID,
    disabled: dropDisabled,
  });

  return (
    <div
      ref={setNodeRef}
      className='pointer-events-none flex h-44 w-14 shrink-0 items-center self-center lg:hidden'
    >
      <button
        type='button'
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={controlsId}
        aria-label={expanded ? '收合未排程景點' : '展開未排程景點'}
        className={`pointer-events-auto flex flex-col items-center gap-2 rounded-r-xl border border-l-0 px-1.5 py-3 shadow-md backdrop-blur-sm transition-colors ${
          /* v8 ignore next 3 -- isOver drag-over styling requires simulating an active dnd-kit drag state */
          isOver
            ? 'border-primary bg-primary/20 text-primary ring-2 ring-primary/40'
            : 'border-border bg-card/95 text-muted-foreground hover:text-primary'
        }`}
      >
        {expanded ? <ChevronsLeft size={18} /> : <ChevronsRight size={18} />}
        <span className='text-sm font-semibold [writing-mode:vertical-rl]'>
          未排程景點
        </span>
        <span className='text-xs font-semibold'>{count}</span>
      </button>
    </div>
  );
}
