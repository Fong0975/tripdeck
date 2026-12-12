import type { SideView } from './usePlannerDrawers';

/** Visible name and panel element id of each trip view. */
export const SIDE_VIEWS: Record<SideView, { label: string; panelId: string }> =
  {
    timeline: { label: '時間軸', panelId: 'timeline-panel' },
    map: { label: '地圖', panelId: 'map-panel' },
  };
