import type { Attraction } from '@/types';

/**
 * Formats an attraction's visiting hours as `09:00 – 11:00`, with `–` standing
 * in for a missing end.
 *
 * @param attraction - The attraction whose times to format.
 * @returns The range, or an empty string when neither time is set.
 */
export function formatTimeRange({
  startTime,
  endTime,
}: Pick<Attraction, 'startTime' | 'endTime'>): string {
  if (!startTime && !endTime) {
    return '';
  }
  return `${startTime ?? '–'} – ${endTime ?? '–'}`;
}
