/** Droppable id of the unscheduled attractions panel. */
export const UNSCHEDULED_DROPPABLE_ID = 'unscheduled';

/**
 * Droppable id of the collapsed unscheduled drawer's edge tab (small
 * screens), which sends a dropped attraction to the unscheduled list.
 */
export const UNSCHEDULED_TAB_DROPPABLE_ID = 'unscheduled-tab';

/** Droppable id of the selected day's attraction list. */
export function dayListDroppableId(dayIndex: number): string {
  return `day-${dayIndex}`;
}

/** Droppable id of a day's tab button. */
export function dayTabDroppableId(dayIndex: number): string {
  return `day-tab-${dayIndex}`;
}

/** Whether a droppable id belongs to a tab button (a day tab or the unscheduled tab). */
export function isTabDroppableId(id: string | number): boolean {
  return (
    id === UNSCHEDULED_TAB_DROPPABLE_ID ||
    (typeof id === 'string' && id.startsWith('day-tab-'))
  );
}

/** Whether a droppable id is a card list: the unscheduled panel or a day's list. */
export function isListDroppableId(id: string | number): boolean {
  return (
    id === UNSCHEDULED_DROPPABLE_ID ||
    (typeof id === 'string' && /^day-\d+$/.test(id))
  );
}
