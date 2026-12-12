/** Droppable id of the unscheduled attractions panel. */
export const UNSCHEDULED_DROPPABLE_ID = 'unscheduled';

/** Droppable id of the selected day's attraction list. */
export function dayListDroppableId(dayIndex: number): string {
  return `day-${dayIndex}`;
}

/** Droppable id of a day's tab button. */
export function dayTabDroppableId(dayIndex: number): string {
  return `day-tab-${dayIndex}`;
}
