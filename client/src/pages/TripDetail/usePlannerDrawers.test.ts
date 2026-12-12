import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { usePlannerDrawers } from './usePlannerDrawers';

type Action = 'toggleUnscheduled' | 'toggleTimeline' | 'closeAll';

interface View {
  unscheduledOpen: boolean;
  timelineOpen: boolean;
  timelineInColumn: boolean;
  timelineOverlay: boolean;
}

const NOTHING: View = {
  unscheduledOpen: false,
  timelineOpen: false,
  timelineInColumn: false,
  timelineOverlay: false,
};
const UNSCHEDULED: View = { ...NOTHING, unscheduledOpen: true };
const COLUMN: View = { ...NOTHING, timelineOpen: true, timelineInColumn: true };
const OVERLAY: View = { ...NOTHING, timelineOpen: true, timelineOverlay: true };

function run(isDesktop: boolean, actions: Action[]): View {
  const { result } = renderHook(() => usePlannerDrawers(isDesktop));
  for (const action of actions) {
    act(() => result.current[action]());
  }
  const { unscheduledOpen, timelineOpen, timelineInColumn, timelineOverlay } =
    result.current;
  return { unscheduledOpen, timelineOpen, timelineInColumn, timelineOverlay };
}

describe('usePlannerDrawers', () => {
  it.each<{ name: string; actions: Action[]; expected: View }>([
    { name: 'starts with nothing open', actions: [], expected: NOTHING },
    {
      name: 'opens the unscheduled drawer',
      actions: ['toggleUnscheduled'],
      expected: UNSCHEDULED,
    },
    {
      name: 'closes the unscheduled drawer when toggled again',
      actions: ['toggleUnscheduled', 'toggleUnscheduled'],
      expected: NOTHING,
    },
    {
      name: 'opens the timeline as an overlay drawer',
      actions: ['toggleTimeline'],
      expected: OVERLAY,
    },
    {
      name: 'closes the timeline when toggled again',
      actions: ['toggleTimeline', 'toggleTimeline'],
      expected: NOTHING,
    },
    {
      name: 'closes the unscheduled drawer when the timeline opens',
      actions: ['toggleUnscheduled', 'toggleTimeline'],
      expected: OVERLAY,
    },
    {
      name: 'closes the timeline when the unscheduled drawer opens',
      actions: ['toggleTimeline', 'toggleUnscheduled'],
      expected: UNSCHEDULED,
    },
    {
      name: 'closes everything',
      actions: ['toggleTimeline', 'closeAll'],
      expected: NOTHING,
    },
  ])('on a small screen $name', ({ actions, expected }) => {
    expect(run(false, actions)).toEqual(expected);
  });

  it.each<{ name: string; actions: Action[]; expected: View }>([
    { name: 'starts with nothing open', actions: [], expected: NOTHING },
    {
      name: 'swaps the timeline into the column on the first toggle',
      actions: ['toggleTimeline'],
      expected: COLUMN,
    },
    {
      name: 'expands the timeline over the planner on the second toggle',
      actions: ['toggleTimeline', 'toggleTimeline'],
      expected: OVERLAY,
    },
    {
      name: 'shrinks the timeline back to the column on the third toggle',
      actions: ['toggleTimeline', 'toggleTimeline', 'toggleTimeline'],
      expected: COLUMN,
    },
    {
      name: 'goes back to the unscheduled list from the column',
      actions: ['toggleTimeline', 'toggleUnscheduled'],
      expected: NOTHING,
    },
    {
      name: 'goes back to the unscheduled list from the overlay',
      actions: ['toggleTimeline', 'toggleTimeline', 'toggleUnscheduled'],
      expected: NOTHING,
    },
    {
      name: 'never opens the unscheduled drawer',
      actions: ['toggleUnscheduled'],
      expected: NOTHING,
    },
    {
      name: 'closes the column',
      actions: ['toggleTimeline', 'closeAll'],
      expected: NOTHING,
    },
    {
      name: 'closes the overlay',
      actions: ['toggleTimeline', 'toggleTimeline', 'closeAll'],
      expected: NOTHING,
    },
    {
      name: 'reopens as a column after being closed from the overlay',
      actions: [
        'toggleTimeline',
        'toggleTimeline',
        'closeAll',
        'toggleTimeline',
      ],
      expected: COLUMN,
    },
    {
      name: 'reopens as a column after returning to the unscheduled list',
      actions: [
        'toggleTimeline',
        'toggleTimeline',
        'toggleUnscheduled',
        'toggleTimeline',
      ],
      expected: COLUMN,
    },
  ])('on a large screen $name', ({ actions, expected }) => {
    expect(run(true, actions)).toEqual(expected);
  });
});
