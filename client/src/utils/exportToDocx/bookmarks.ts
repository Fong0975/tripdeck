/**
 * Bookmark ids shared by the itinerary headings and the overview links that
 * jump to them. Word limits ids to 40 characters without spaces.
 */

/** @returns The bookmark id of a day's heading. */
export function dayBookmarkId(dayId: number): string {
  return `day_${dayId}`;
}

/** @returns The bookmark id of an attraction's name. */
export function attractionBookmarkId(attractionId: number): string {
  return `spot_${attractionId}`;
}
