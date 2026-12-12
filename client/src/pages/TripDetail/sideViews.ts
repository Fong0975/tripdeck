import type { SideView } from './usePlannerDrawers';

interface SideViewInfo {
  /** Short name, used on the toggles. */
  label: string;
  /** Heading of the view. */
  title: string;
  /** Element id of the large-screen panel. */
  panelId: string;
}

export const SIDE_VIEWS: Record<SideView, SideViewInfo> = {
  timeline: {
    label: '時間軸',
    title: '行程時間軸',
    panelId: 'timeline-panel',
  },
  map: { label: '地圖', title: '行程地圖', panelId: 'map-panel' },
};
