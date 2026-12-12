import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { MapsAvailability } from '@/utils/mapsApi';

import DayActions from './DayActions';

describe('DayActions', () => {
  it('calls onEdit when the edit button is clicked', async () => {
    const onEdit = vi.fn();
    const user = userEvent.setup();
    render(<DayActions onEdit={onEdit} />);

    await user.click(screen.getByRole('button', { name: '編輯當日設定' }));

    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it.each<{
    description: string;
    availability?: MapsAvailability;
    withHandler: boolean;
    expectButton: boolean;
  }>([
    {
      description: 'ready with a handler',
      availability: { state: 'ready' },
      withHandler: true,
      expectButton: true,
    },
    {
      description: 'exhausted with a handler',
      availability: { state: 'exhausted', resetAt: null },
      withHandler: true,
      expectButton: true,
    },
    {
      description: 'unavailable with a handler',
      availability: { state: 'unavailable' },
      withHandler: true,
      expectButton: false,
    },
    {
      description: 'defaulted (unavailable) with a handler',
      availability: undefined,
      withHandler: true,
      expectButton: false,
    },
    {
      description: 'ready without a handler',
      availability: { state: 'ready' },
      withHandler: false,
      expectButton: false,
    },
  ])(
    'shows the map button only when $description is $expectButton',
    ({ availability, withHandler, expectButton }) => {
      render(
        <DayActions
          onEdit={vi.fn()}
          onOpenMap={withHandler ? vi.fn() : undefined}
          mapAvailability={availability}
        />,
      );

      expect(screen.queryByLabelText('檢視當日地圖') !== null).toBe(
        expectButton,
      );
    },
  );

  it.each([
    { name: 'ready', availability: { state: 'ready' } as const, calls: 1 },
    {
      name: 'exhausted',
      availability: { state: 'exhausted', resetAt: null } as const,
      calls: 0,
    },
  ])(
    'forwards the map click only when the map is $name',
    async ({ availability, calls }) => {
      const onOpenMap = vi.fn();
      const user = userEvent.setup();
      render(
        <DayActions
          onEdit={vi.fn()}
          onOpenMap={onOpenMap}
          mapAvailability={availability}
        />,
      );

      await user.click(screen.getByLabelText('檢視當日地圖'));

      expect(onOpenMap).toHaveBeenCalledTimes(calls);
    },
  );
});
