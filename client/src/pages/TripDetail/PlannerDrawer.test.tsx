import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import PlannerDrawer from './PlannerDrawer';

function renderDrawer(
  overrides: Partial<Parameters<typeof PlannerDrawer>[0]> = {},
) {
  render(
    <PlannerDrawer
      id='panel'
      open={false}
      inert={false}
      panelClassName='custom-panel'
      {...overrides}
    >
      <p>drawer-content</p>
    </PlannerDrawer>,
  );
}

function getPanel(): HTMLElement {
  return document.getElementById('panel')!;
}

/** The element that slides the panel in and out. */
function getFrame(): HTMLElement {
  // The frame has no role or text of its own to query by.

  return getPanel().parentElement!;
}

describe('PlannerDrawer', () => {
  it.each([
    { instant: false, slides: true },
    { instant: true, slides: false },
  ])('slides=$slides when instant=$instant', ({ instant, slides }) => {
    renderDrawer({ instant });

    const frame = expect(getFrame());
    (slides ? frame : frame.not).toHaveClass('transition-transform');
  });

  it('renders the content inside the panel', () => {
    renderDrawer();

    expect(getPanel()).toHaveTextContent('drawer-content');
  });

  it('works without a panelClassName', () => {
    renderDrawer({ panelClassName: undefined });

    expect(getPanel()).toHaveTextContent('drawer-content');
    expect(getPanel().className).not.toContain('undefined');
  });

  it.each([
    {
      name: 'a collapsed drawer',
      open: false,
      has: ['absolute', 'left-(--planner-bar-w)', '-translate-x-full', 'z-40'],
      lacks: ['translate-x-0', 'z-50'],
    },
    {
      name: 'an open drawer',
      open: true,
      has: ['absolute', 'left-(--planner-bar-w)', 'translate-x-0', 'z-50'],
      lacks: ['-translate-x-full', 'z-40'],
    },
  ] as const)('positions $name', ({ open, has, lacks }) => {
    renderDrawer({ open });

    const frame = getFrame();
    has.forEach(name => expect(frame).toHaveClass(name));
    lacks.forEach(name => expect(frame).not.toHaveClass(name));
  });

  it.each([
    { name: 'is not set', columnFromLg: undefined, dissolves: false },
    { name: 'is false', columnFromLg: false, dissolves: false },
    { name: 'is true', columnFromLg: true, dissolves: true },
  ])(
    'dissolves into the grid from lg only when columnFromLg $name',
    ({ columnFromLg, dissolves }) => {
      renderDrawer({ columnFromLg });

      const frame = expect(getFrame());
      (dissolves ? frame : frame.not).toHaveClass('lg:contents');
    },
  );

  it.each([
    { open: false, interactive: false },
    { open: true, interactive: true },
  ])(
    'makes the panel interactive only when open ($open)',
    ({ open, interactive }) => {
      renderDrawer({ open });

      expect(getPanel()).toHaveClass('custom-panel');
      const panel = expect(getPanel());
      (interactive ? panel : panel.not).toHaveClass('pointer-events-auto');
    },
  );

  it.each([
    { inert: true, expected: true },
    { inert: false, expected: false },
  ])('sets inert=$inert on the panel', ({ inert, expected }) => {
    renderDrawer({ inert });

    const panel = expect(getPanel());
    (expected ? panel : panel.not).toHaveAttribute('inert');
  });
});
