import { useDroppable } from '@dnd-kit/core';
import { Inbox, X } from 'lucide-react';
import type { ReactNode } from 'react';

import { UNSCHEDULED_TAB_DROPPABLE_ID } from '@/utils/dndIds';

import BarButton from './BarButton';

interface Props {
  /** Number of unscheduled attractions. */
  unscheduledCount: number;
  /** Id of the drawer the button opens and closes. */
  unscheduledPanelId: string;
  unscheduledOpen: boolean;
  /** A dragged card is over the unscheduled list or the button. */
  highlighted: boolean;
  onToggleUnscheduled: () => void;
  /** Further buttons, after the unscheduled one. */
  children?: ReactNode;
}

/**
 * The bar of the planner on small screens, within thumb reach, opening and
 * closing the unscheduled drawer. It sits under the planner, or becomes a rail
 * on its left edge on short screens. The button is also a drop target:
 * releasing a dragged attraction on it moves the attraction to that list, and
 * resting on it opens or closes the drawer.
 */
export default function PlannerBottomBar({
  unscheduledCount,
  unscheduledPanelId,
  unscheduledOpen,
  highlighted,
  onToggleUnscheduled,
  children,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: UNSCHEDULED_TAB_DROPPABLE_ID,
  });
  /* v8 ignore next -- isOver requires simulating an active dnd-kit drag state */
  const outlined = isOver || highlighted;

  return (
    <div className='absolute inset-x-0 bottom-0 flex h-(--planner-bar-h) items-start gap-2 border-t border-border bg-card px-3 pt-2 short:top-0 short:right-auto short:z-40 short:h-auto short:w-(--planner-bar-w) short:flex-col short:items-stretch short:border-t-0 short:border-r short:px-1.5 short:pb-[env(safe-area-inset-bottom,0px)]'>
      <BarButton
        ref={setNodeRef}
        icon={unscheduledOpen ? X : Inbox}
        tone={outlined ? 'highlighted' : unscheduledOpen ? 'expanded' : 'idle'}
        aria-expanded={unscheduledOpen}
        aria-controls={unscheduledPanelId}
        aria-label={unscheduledOpen ? '收合景點' : '展開景點'}
        onClick={onToggleUnscheduled}
      >
        景點
        <span className='text-xs font-semibold tabular-nums'>
          {unscheduledCount}
        </span>
      </BarButton>
      {children}
    </div>
  );
}
