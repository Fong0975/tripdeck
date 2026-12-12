import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { DayMapPanelProps } from '@/components/DayMap/DayMapPanel';
import { makeDay } from '@/test-utils/fixtures';

import SideViewContent from './SideViewContent';
import type { SideView } from './usePlannerDrawers';

vi.mock('@/components/DayMap/DayMapPanel', () => ({
  default: (props: DayMapPanelProps) => <p>map-panel-{props.activeIndex}</p>,
}));

vi.mock('@/components/DayMap/DayMapSection', () => ({
  default: (props: DayMapPanelProps) => <p>map-section-{props.activeIndex}</p>,
}));

vi.mock('@/components/TripTimeline', () => ({
  default: (props: { days: unknown[]; showHeading: boolean }) => (
    <p>
      timeline-{props.days.length}-heading-{String(props.showHeading)}
    </p>
  ),
}));

describe('SideViewContent', () => {
  it.each<{ view: SideView; showHeading: boolean; expected: string }>([
    {
      view: 'timeline',
      showHeading: true,
      expected: 'timeline-1-heading-true',
    },
    {
      view: 'timeline',
      showHeading: false,
      expected: 'timeline-1-heading-false',
    },
    { view: 'map', showHeading: true, expected: 'map-section-0' },
    { view: 'map', showHeading: false, expected: 'map-panel-0' },
  ])(
    'shows $expected for the $view view with showHeading=$showHeading',
    ({ view, showHeading, expected }) => {
      render(
        <SideViewContent
          view={view}
          showHeading={showHeading}
          tripId={7}
          days={[makeDay()]}
          unscheduledAttractions={[]}
          activeIndex={0}
          onSelectDay={vi.fn()}
        />,
      );

      expect(screen.getByText(expected)).toBeInTheDocument();
    },
  );
});
