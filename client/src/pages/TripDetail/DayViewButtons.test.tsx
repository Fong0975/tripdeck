import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { MapsAvailability } from '@/utils/mapsApi';

import DayViewButtons from './DayViewButtons';
import type { SideView } from './usePlannerDrawers';

const READY: MapsAvailability = { state: 'ready' };

function renderButtons(mapAvailability: MapsAvailability = READY) {
  const onOpen = vi.fn();
  render(<DayViewButtons mapAvailability={mapAvailability} onOpen={onOpen} />);
  return { onOpen };
}

describe('DayViewButtons', () => {
  it.each<{ name: string; button: string; view: SideView }>([
    { name: 'timeline', button: '檢視時間軸', view: 'timeline' },
    { name: 'map', button: '檢視地圖', view: 'map' },
  ])('opens the $name from its button', async ({ button, view }) => {
    const user = userEvent.setup();
    const { onOpen } = renderButtons();

    await user.click(screen.getByRole('button', { name: button }));

    expect(onOpen).toHaveBeenCalledWith(view);
  });

  it('omits the map button while the map is unavailable', () => {
    renderButtons({ state: 'unavailable' });

    expect(
      screen.getByRole('button', { name: '檢視時間軸' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '檢視地圖' }),
    ).not.toBeInTheDocument();
  });

  it('keeps the map button inert and explains why when exhausted', async () => {
    const user = userEvent.setup();
    const { onOpen } = renderButtons({ state: 'exhausted', resetAt: null });
    const button = screen.getByRole('button', { name: '檢視地圖' });

    await user.click(button);

    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAttribute('title', '今日地圖額度已用完，請明天再試');
    expect(onOpen).not.toHaveBeenCalled();
  });
});
