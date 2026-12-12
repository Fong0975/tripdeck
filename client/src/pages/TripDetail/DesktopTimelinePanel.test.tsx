import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import DesktopTimelinePanel from './DesktopTimelinePanel';

function renderPanel(
  overrides: Partial<Parameters<typeof DesktopTimelinePanel>[0]> = {},
) {
  return render(
    <DesktopTimelinePanel
      id='panel'
      open
      full={false}
      tab={<button>the-tab</button>}
      {...overrides}
    >
      <p>timeline-content</p>
    </DesktopTimelinePanel>,
  );
}

/** The element that grows and shrinks; it has no role or text of its own to query by. */
function getFrame(): HTMLElement {
  return document.getElementById('panel')!.parentElement!;
}

describe('DesktopTimelinePanel', () => {
  it('renders nothing while closed', () => {
    const { container } = renderPanel({ open: false });

    expect(container).toBeEmptyDOMElement();
  });

  it('renders the content inside an aside with the given id', () => {
    renderPanel();

    // The panel is only identifiable by its id.
    // eslint-disable-next-line testing-library/no-node-access
    const panel = document.getElementById('panel')!;
    expect(panel.tagName).toBe('ASIDE');
    expect(panel).toHaveTextContent('timeline-content');
  });

  it.each([
    {
      name: 'sized like the unscheduled column',
      full: false,
      has: [
        'absolute',
        'left-0',
        'z-50',
        'flex',
        'overflow-hidden',
        'inset-y-6',
        'rounded-r-2xl',
        'border-l-0',
        'w-[clamp(20rem,32%,30rem)]',
      ],
      lacks: ['w-full'],
      tabShown: false,
    },
    {
      name: 'expanded over the planner body',
      full: true,
      has: [
        'absolute',
        'left-0',
        'z-50',
        'flex',
        'overflow-hidden',
        'inset-y-6',
        'rounded-r-2xl',
        'border-l-0',
        'w-full',
      ],
      lacks: [],
      tabShown: true,
    },
  ])('is $name', ({ full, has, lacks, tabShown }) => {
    renderPanel({ full });

    const frame = getFrame();
    has.forEach(name => expect(frame).toHaveClass(name));
    lacks.forEach(name => expect(frame).not.toHaveClass(name));
    expect(frame.className).toContain('transition-[width]');
    expect(screen.queryByText('the-tab') !== null).toBe(tabShown);
  });

  it('keeps the tab beside the panel, not inside it, while expanded', () => {
    renderPanel({ full: true });

    expect(getFrame()).toContainElement(screen.getByText('the-tab'));
    // The panel is only identifiable by its id.
    // eslint-disable-next-line testing-library/no-node-access
    expect(document.getElementById('panel')).not.toContainElement(
      screen.getByText('the-tab'),
    );
  });
});
