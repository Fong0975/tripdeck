import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { DayMapPanelProps } from './DayMapPanel';
import DayMapSection from './DayMapSection';

vi.mock('./DayMapPanel', () => ({
  default: ({ tripId, activeIndex }: DayMapPanelProps) => (
    <p>
      panel-trip-{tripId}-day-{activeIndex}
    </p>
  ),
}));

describe('DayMapSection', () => {
  it('shows the map panel with its props in a titled region', () => {
    render(
      <DayMapSection
        tripId={7}
        days={[]}
        unscheduledAttractions={[]}
        activeIndex={1}
        onSelectDay={vi.fn()}
      />,
    );

    const region = screen.getByRole('region', { name: '行程地圖' });
    expect(region).toContainElement(
      screen.getByRole('heading', { name: '行程地圖' }),
    );
    expect(region).toHaveTextContent('panel-trip-7-day-1');
  });
});
