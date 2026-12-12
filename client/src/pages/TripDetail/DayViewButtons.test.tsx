import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { MapsAvailability } from '@/utils/mapsApi';

import DayViewButtons from './DayViewButtons';
import type { SideView } from './usePlannerDrawers';

const READY: MapsAvailability = { state: 'ready' };

type Placement = 'title' | 'rail';

function renderButtons(
  placement: Placement,
  mapAvailability: MapsAvailability = READY,
) {
  const onOpen = vi.fn();
  render(
    <DayViewButtons
      placement={placement}
      mapAvailability={mapAvailability}
      onOpen={onOpen}
    />,
  );
  return { onOpen };
}

describe.each<Placement>(['title', 'rail'])(
  'DayViewButtons in the %s',
  placement => {
    it.each([
      { button: '檢視時間軸', text: '時間軸' },
      { button: '檢視地圖', text: '地圖' },
    ])('labels "$button" only in the rail', ({ button, text }) => {
      renderButtons(placement);

      const visible = placement === 'rail' ? text : '';
      expect(screen.getByRole('button', { name: button })).toHaveTextContent(
        new RegExp(`^${visible}$`),
      );
    });

    it.each<{ name: string; button: string; view: SideView }>([
      { name: 'timeline', button: '檢視時間軸', view: 'timeline' },
      { name: 'map', button: '檢視地圖', view: 'map' },
    ])('opens the $name from its button', async ({ button, view }) => {
      const user = userEvent.setup();
      const { onOpen } = renderButtons(placement);

      await user.click(screen.getByRole('button', { name: button }));

      expect(onOpen).toHaveBeenCalledWith(view);
    });

    it('omits the map button while the map is unavailable', () => {
      renderButtons(placement, { state: 'unavailable' });

      expect(
        screen.getByRole('button', { name: '檢視時間軸' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: '檢視地圖' }),
      ).not.toBeInTheDocument();
    });

    it('keeps the map button inert and explains why when exhausted', async () => {
      const user = userEvent.setup();
      const { onOpen } = renderButtons(placement, {
        state: 'exhausted',
        resetAt: null,
      });
      const button = screen.getByRole('button', { name: '檢視地圖' });

      await user.click(button);

      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).toHaveAttribute('title', '今日地圖額度已用完，請明天再試');
      expect(onOpen).not.toHaveBeenCalled();
    });
  },
);
