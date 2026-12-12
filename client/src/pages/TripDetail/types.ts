import type { Attraction, TravelConnection } from '@/types';

/**
 * Which modal (if any) the trip detail page currently shows. A null
 * `dayIndex` on the attraction modals means the unscheduled list.
 */
export type ModalState =
  | { type: 'none' }
  | { type: 'editTrip' }
  | { type: 'addAttraction'; dayIndex: number | null }
  | {
      type: 'editAttraction';
      dayIndex: number | null;
      attraction: Attraction;
    }
  | { type: 'editConnection'; dayIndex: number; connection: TravelConnection }
  | { type: 'editDayNote'; dayIndex: number }
  | { type: 'dayMap'; dayIndex: number }
  | { type: 'timeline' }
  | { type: 'export' };
