import { useDroppable } from '@dnd-kit/core';

import { DROP_TARGET_ACTIVE_CLASS } from '@/components/ui/dropTargetStyles';
import type { DayPlan } from '@/types';
import { formatDayDate } from '@/utils/dayLabel';
import { dayTabDroppableId } from '@/utils/dndIds';

interface TabProps {
  day: DayPlan;
  dayIndex: number;
  selected: boolean;
  onSelect: (dayIndex: number) => void;
}

/** One day button; also a drop target that appends a dropped attraction to the day. */
function DayTab({ day, dayIndex, selected, onSelect }: TabProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: dayTabDroppableId(dayIndex),
  });

  return (
    <button
      ref={setNodeRef}
      type='button'
      aria-pressed={selected}
      onClick={() => onSelect(dayIndex)}
      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors pointer-coarse:min-h-10 ${
        /* v8 ignore next 5 -- isOver drag-over styling requires simulating an active dnd-kit drag state */
        isOver
          ? `${DROP_TARGET_ACTIVE_CLASS} text-primary`
          : selected
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground'
      }`}
    >
      第 {day.day} 天
      <span className='ml-1.5 text-xs font-normal opacity-80'>
        {formatDayDate(day.date, 'M/d')}
      </span>
    </button>
  );
}

interface Props {
  days: DayPlan[];
  selectedIndex: number;
  onSelect: (dayIndex: number) => void;
}

/**
 * Row of buttons switching the planner between days. Each button is also a
 * drop target, so a dragged attraction can be sent to another day without
 * switching to it first. The padding keeps the drag-over ring from being
 * clipped by the scrollable row.
 */
export default function DayTabsBar({ days, selectedIndex, onSelect }: Props) {
  return (
    <div
      role='group'
      aria-label='選擇日期'
      className='flex gap-2 overflow-x-auto p-1.5'
    >
      {days.map((day, index) => (
        <DayTab
          key={day.id}
          day={day}
          dayIndex={index}
          selected={index === selectedIndex}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
