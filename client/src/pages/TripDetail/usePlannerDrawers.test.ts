import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { usePlannerDrawers, type PlannerDrawers } from './usePlannerDrawers';

type Action = 'toggleUnscheduled' | 'timeline' | 'map' | 'closeAll';

type View = Pick<
  PlannerDrawers,
  'unscheduledOpen' | 'sideView' | 'sideViewFull'
>;

const NOTHING: View = {
  unscheduledOpen: false,
  sideView: null,
  sideViewFull: false,
};
const UNSCHEDULED: View = { ...NOTHING, unscheduledOpen: true };
const COLUMN: View = { ...NOTHING, sideView: 'timeline' };
const OVERLAY: View = { ...COLUMN, sideViewFull: true };
const MAP_COLUMN: View = { ...NOTHING, sideView: 'map' };
const MAP_OVERLAY: View = { ...MAP_COLUMN, sideViewFull: true };

function run(isDesktop: boolean, actions: Action[]): View {
  const { result } = renderHook(() => usePlannerDrawers(isDesktop));
  for (const action of actions) {
    act(() => {
      if (action === 'timeline' || action === 'map') {
        result.current.toggleSideView(action);
      } else {
        result.current[action]();
      }
    });
  }
  const { unscheduledOpen, sideView, sideViewFull } = result.current;
  return { unscheduledOpen, sideView, sideViewFull };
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
      actions: ['timeline'],
      expected: OVERLAY,
    },
    {
      name: 'closes the timeline when toggled again',
      actions: ['timeline', 'timeline'],
      expected: NOTHING,
    },
    {
      name: 'closes the unscheduled drawer when the timeline opens',
      actions: ['toggleUnscheduled', 'timeline'],
      expected: OVERLAY,
    },
    {
      name: 'closes the timeline when the unscheduled drawer opens',
      actions: ['timeline', 'toggleUnscheduled'],
      expected: UNSCHEDULED,
    },
    {
      name: 'closes everything',
      actions: ['timeline', 'closeAll'],
      expected: NOTHING,
    },
    {
      name: 'switches from the timeline to the map',
      actions: ['timeline', 'map'],
      expected: MAP_OVERLAY,
    },
    {
      name: 'closes the map when toggled again',
      actions: ['map', 'map'],
      expected: NOTHING,
    },
  ])('on a small screen $name', ({ actions, expected }) => {
    expect(run(false, actions)).toEqual(expected);
  });

  it.each<{ name: string; actions: Action[]; expected: View }>([
    { name: 'starts with nothing open', actions: [], expected: NOTHING },
    {
      name: 'swaps the timeline into the column on the first toggle',
      actions: ['timeline'],
      expected: COLUMN,
    },
    {
      name: 'expands the timeline over the planner on the second toggle',
      actions: ['timeline', 'timeline'],
      expected: OVERLAY,
    },
    {
      name: 'shrinks the timeline back to the column on the third toggle',
      actions: ['timeline', 'timeline', 'timeline'],
      expected: COLUMN,
    },
    {
      name: 'goes back to the unscheduled list from the column',
      actions: ['timeline', 'toggleUnscheduled'],
      expected: NOTHING,
    },
    {
      name: 'goes back to the unscheduled list from the overlay',
      actions: ['timeline', 'timeline', 'toggleUnscheduled'],
      expected: NOTHING,
    },
    {
      name: 'never opens the unscheduled drawer',
      actions: ['toggleUnscheduled'],
      expected: NOTHING,
    },
    {
      name: 'closes the column',
      actions: ['timeline', 'closeAll'],
      expected: NOTHING,
    },
    {
      name: 'closes the overlay',
      actions: ['timeline', 'timeline', 'closeAll'],
      expected: NOTHING,
    },
    {
      name: 'reopens as a column after being closed from the overlay',
      actions: ['timeline', 'timeline', 'closeAll', 'timeline'],
      expected: COLUMN,
    },
    {
      name: 'reopens as a column after returning to the unscheduled list',
      actions: ['timeline', 'timeline', 'toggleUnscheduled', 'timeline'],
      expected: COLUMN,
    },
    {
      name: 'swaps the map into the column',
      actions: ['map'],
      expected: MAP_COLUMN,
    },
    {
      name: 'expands the map on its second toggle',
      actions: ['map', 'map'],
      expected: MAP_OVERLAY,
    },
    {
      name: 'switches from the timeline column to the map column',
      actions: ['timeline', 'map'],
      expected: MAP_COLUMN,
    },
    {
      name: 'starts over as a column when switching from the overlay',
      actions: ['timeline', 'timeline', 'map'],
      expected: MAP_COLUMN,
    },
  ])('on a large screen $name', ({ actions, expected }) => {
    expect(run(true, actions)).toEqual(expected);
  });
});
