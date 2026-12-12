import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { MapsAvailability } from '@/utils/mapsApi';

import SideViewTabs from './SideViewTabs';
import type { SideView } from './usePlannerDrawers';

const READY: MapsAvailability = { state: 'ready' };
const EXHAUSTED: MapsAvailability = { state: 'exhausted', resetAt: null };

function renderTabs(
  sideView: SideView | null = null,
  mapAvailability: MapsAvailability = READY,
) {
  const onToggle = vi.fn();
  render(
    <SideViewTabs
      sideView={sideView}
      mapAvailability={mapAvailability}
      onToggle={onToggle}
    />,
  );
  return { onToggle };
}

function tabNames(): (string | null)[] {
  return screen
    .getAllByRole('button')
    .map(tab => tab.getAttribute('aria-label'));
}

describe('SideViewTabs', () => {
  it.each<{
    name: string;
    sideView: SideView | null;
    availability: MapsAvailability;
    expected: string[];
  }>([
    {
      name: 'both tabs',
      sideView: null,
      availability: READY,
      expected: ['展開時間軸', '展開地圖'],
    },
    {
      name: 'no map tab while the map is unavailable',
      sideView: null,
      availability: { state: 'unavailable' },
      expected: ['展開時間軸'],
    },
    {
      name: 'the full-screen action on the shown timeline',
      sideView: 'timeline',
      availability: READY,
      expected: ['全螢幕展開時間軸', '展開地圖'],
    },
    {
      name: 'the full-screen action on the shown map',
      sideView: 'map',
      availability: READY,
      expected: ['展開時間軸', '全螢幕展開地圖'],
    },
  ])('shows $name', ({ sideView, availability, expected }) => {
    renderTabs(sideView, availability);

    expect(tabNames()).toEqual(expected);
  });

  it.each<{ name: string; tab: string; view: SideView }>([
    { name: 'timeline', tab: '展開時間軸', view: 'timeline' },
    { name: 'map', tab: '展開地圖', view: 'map' },
  ])('toggles the $name view from its tab', async ({ tab, view }) => {
    const user = userEvent.setup();
    const { onToggle } = renderTabs();

    await user.click(screen.getByRole('button', { name: tab }));

    expect(onToggle).toHaveBeenCalledWith(view);
  });

  it.each<{ name: string; sideView: SideView | null; disabled: boolean }>([
    { name: 'disables', sideView: null, disabled: true },
    { name: 'keeps enabled once shown', sideView: 'map', disabled: false },
  ])(
    '$name the map tab when the quota is exhausted',
    async ({ sideView, disabled }) => {
      const user = userEvent.setup();
      const { onToggle } = renderTabs(sideView, EXHAUSTED);
      const tab = screen.getByRole('button', { name: /展開地圖$/ });

      await user.click(tab);

      expect(tab.matches('[aria-disabled="true"]')).toBe(disabled);
      expect(onToggle).toHaveBeenCalledTimes(disabled ? 0 : 1);
    },
  );
});
