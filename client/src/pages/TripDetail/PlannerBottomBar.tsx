import { useDroppable } from '@dnd-kit/core';
import { Clock, Inbox, X } from 'lucide-react';
import type { ButtonHTMLAttributes, Ref } from 'react';

import { UNSCHEDULED_TAB_DROPPABLE_ID } from '@/utils/dndIds';

interface BarButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Name of the panel, used in the visible label and the accessible name. */
  label: string;
  expanded: boolean;
  /** Outlines the button as the target of the card being dragged. */
  highlighted?: boolean;
  icon: typeof Inbox;
  /** Number shown after the label. */
  count?: number;
  ref?: Ref<HTMLButtonElement>;
}

/** One toggle of the bar; its icon turns into a close mark while expanded. */
function BarButton({
  label,
  expanded,
  highlighted = false,
  icon: Icon,
  count,
  ...rest
}: BarButtonProps) {
  const ShownIcon = expanded ? X : Icon;

  return (
    <button
      type='button'
      aria-expanded={expanded}
      aria-label={expanded ? `收合${label}` : `展開${label}`}
      className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors short:flex-none short:flex-col short:gap-1 short:py-3 short:text-xs ${
        highlighted
          ? 'border-primary bg-primary/5 text-primary'
          : expanded
            ? 'border-border bg-accent text-primary'
            : 'border-border text-muted-foreground hover:text-foreground'
      }`}
      {...rest}
    >
      <ShownIcon size={18} aria-hidden />
      {label}
      {count !== undefined && (
        <span className='text-xs font-semibold tabular-nums'>{count}</span>
      )}
    </button>
  );
}

interface Props {
  /** Number of unscheduled attractions. */
  unscheduledCount: number;
  /** Ids of the drawers the two buttons open and close. */
  unscheduledPanelId: string;
  timelinePanelId: string;
  unscheduledOpen: boolean;
  timelineOpen: boolean;
  /** A dragged card is over the unscheduled list or its button. */
  highlighted: boolean;
  onToggleUnscheduled: () => void;
  onToggleTimeline: () => void;
}

/**
 * The bar of the planner on small screens, within thumb reach, opening and
 * closing the two drawers. It sits under the planner, or becomes a rail on its
 * left edge on short screens.  The unscheduled button is also a drop target:
 * releasing a dragged attraction on it moves the attraction to that list,
 * unless the drawer is already open.
 */
export default function PlannerBottomBar({
  unscheduledCount,
  unscheduledPanelId,
  timelinePanelId,
  unscheduledOpen,
  timelineOpen,
  highlighted,
  onToggleUnscheduled,
  onToggleTimeline,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: UNSCHEDULED_TAB_DROPPABLE_ID,
    disabled: unscheduledOpen,
  });

  return (
    <div className='absolute inset-x-0 bottom-0 flex h-(--planner-bar-h) items-start gap-2 border-t border-border bg-card px-3 pt-2 short:top-0 short:right-auto short:z-60 short:h-auto short:w-(--planner-bar-w) short:flex-col short:items-stretch short:border-t-0 short:border-r short:px-1.5 short:pb-[env(safe-area-inset-bottom,0px)]'>
      <BarButton
        ref={setNodeRef}
        label='景點'
        icon={Inbox}
        count={unscheduledCount}
        expanded={unscheduledOpen}
        /* v8 ignore next -- isOver requires simulating an active dnd-kit drag state */
        highlighted={isOver || highlighted}
        aria-controls={unscheduledPanelId}
        onClick={onToggleUnscheduled}
      />
      <BarButton
        label='時間軸'
        icon={Clock}
        expanded={timelineOpen}
        aria-controls={timelinePanelId}
        onClick={onToggleTimeline}
      />
    </div>
  );
}
