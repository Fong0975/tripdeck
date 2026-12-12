import { format, isValid, parseISO } from 'date-fns';

const EXHAUSTED_BASE = '今日地圖額度已用完';

/**
 * Explains why a map entry point is inert, naming when the quota resets if
 * that is known.
 *
 * @param resetAt - ISO-8601 reset time, or null when unknown.
 * @returns The tooltip text.
 */
export function exhaustedMapTooltip(resetAt: string | null): string {
  const resetDate = resetAt ? parseISO(resetAt) : null;
  return resetDate && isValid(resetDate)
    ? `${EXHAUSTED_BASE}，將於 ${format(resetDate, 'M/d HH:mm')} 重置`
    : `${EXHAUSTED_BASE}，請明天再試`;
}
