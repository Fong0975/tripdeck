import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { makeDay } from '@/test-utils/fixtures';
import { byAriaLabel } from '@/test-utils/queries';

import DayNotesSection from './DayNotesSection';

function getDrawer() {
  return screen.getByRole('group', {
    name: byAriaLabel('該日備註與圖片'),
    hidden: true,
  });
}

const withNotes = () => makeDay({ notes: '記得帶雨傘' });
const withImages = () =>
  makeDay({
    images: [
      { id: 1, filename: 'a.jpg', title: 'A' },
      { id: 2, filename: 'b.jpg', title: 'B' },
    ],
  });

describe('DayNotesSection', () => {
  it('renders its children', () => {
    render(
      <DayNotesSection day={makeDay()}>
        <span>child-content</span>
      </DayNotesSection>,
    );

    expect(screen.getByText('child-content')).toBeInTheDocument();
  });

  it('draws no divider when there is nothing after the actions', () => {
    const { container } = render(<DayNotesSection day={makeDay()} />);

    // The divider is a decorative aria-hidden span with no role or text.
    // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container
    expect(container.querySelector('span.w-px')).not.toBeInTheDocument();
  });

  it('renders actions before the children', () => {
    render(
      <DayNotesSection day={makeDay()} actions={<button>action-btn</button>}>
        <span>child-content</span>
      </DayNotesSection>,
    );

    const action = screen.getByText('action-btn');
    const child = screen.getByText('child-content');

    const position = action.compareDocumentPosition(child);
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it.each([
    {
      name: 'no notes and no images',
      day: makeDay(),
      hasSummary: false,
      dividers: 1,
    },
    { name: 'notes', day: withNotes(), hasSummary: true, dividers: 2 },
    { name: 'images', day: withImages(), hasSummary: true, dividers: 2 },
  ])(
    'with $name: summary presence is $hasSummary and there are $dividers dividers',
    ({ day, hasSummary, dividers }) => {
      const { container } = render(
        <DayNotesSection day={day}>
          <span>child-content</span>
        </DayNotesSection>,
      );

      // The divider is a decorative aria-hidden span with no role or text.
      // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container
      const found = container.querySelectorAll('span.w-px');
      expect(found).toHaveLength(dividers);
      expect(
        screen.queryByRole('group', {
          name: byAriaLabel('該日備註與圖片'),
          hidden: true,
        }) !== null,
      ).toBe(hasSummary);
    },
  );

  it('shows a notes icon when the day has notes', () => {
    render(<DayNotesSection day={withNotes()} />);

    expect(screen.getByLabelText('含備註文字')).toBeInTheDocument();
  });

  it('does not show a notes icon when the day has no notes', () => {
    render(<DayNotesSection day={makeDay()} />);

    expect(screen.queryByLabelText('含備註文字')).not.toBeInTheDocument();
  });

  it('shows the image count when the day has images', () => {
    render(<DayNotesSection day={withImages()} />);

    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('keeps the drawer hidden from assistive tech until the summary is hovered, then reveals notes and images', async () => {
    const user = userEvent.setup();
    render(
      <DayNotesSection
        day={makeDay({
          notes: '記得帶雨傘',
          images: [{ id: 1, filename: 'a.jpg', title: 'Cover' }],
        })}
      />,
    );

    const drawer = getDrawer();
    expect(drawer).toHaveAttribute('aria-hidden', 'true');

    await user.hover(screen.getByLabelText('含備註文字'));

    expect(drawer).toHaveAttribute('aria-hidden', 'false');
    expect(within(drawer).getByText('記得帶雨傘')).toBeInTheDocument();
    expect(within(drawer).getByTitle('Cover')).toBeInTheDocument();
  });

  it('does not open the drawer when children are hovered', async () => {
    const user = userEvent.setup();
    render(
      <DayNotesSection day={withNotes()}>
        <span>child-content</span>
      </DayNotesSection>,
    );

    await user.hover(screen.getByText('child-content'));

    expect(getDrawer()).toHaveAttribute('aria-hidden', 'true');
  });

  it('collapses the drawer again on mouse leave', async () => {
    const user = userEvent.setup();
    render(<DayNotesSection day={withNotes()} />);
    const hoverTarget = screen.getByLabelText('含備註文字');

    await user.hover(hoverTarget);
    expect(getDrawer()).toHaveAttribute('aria-hidden', 'false');

    await user.unhover(hoverTarget);
    expect(getDrawer()).toHaveAttribute('aria-hidden', 'true');
  });

  it.each<{
    name: string;
    taps: ('summary' | 'notes' | 'outside')[];
    open: boolean;
  }>([
    { name: 'one tap on the summary', taps: ['summary'], open: true },
    { name: 'a second tap', taps: ['summary', 'summary'], open: false },
    { name: 'a tap outside', taps: ['summary', 'outside'], open: false },
    { name: 'a tap on the notes', taps: ['summary', 'notes'], open: true },
  ])('is open=$open after $name', async ({ taps, open }) => {
    const user = userEvent.setup();
    render(
      <>
        <DayNotesSection day={withNotes()} />
        <p>outside</p>
      </>,
    );

    for (const tap of taps) {
      const target = {
        summary: () => screen.getByLabelText('含備註文字'),
        notes: () => screen.getByText('記得帶雨傘'),
        outside: () => screen.getByText('outside'),
      }[tap]();
      await user.pointer({ keys: '[TouchA]', target });
    }

    expect(getDrawer()).toHaveAttribute('aria-hidden', String(!open));
  });

  it('opens the lightbox when an image thumbnail is clicked', async () => {
    const user = userEvent.setup();
    render(
      <DayNotesSection
        day={makeDay({
          images: [{ id: 1, filename: 'a.jpg', title: 'Cover' }],
        })}
      />,
    );

    await user.hover(screen.getByText('1'));
    await user.click(within(getDrawer()).getByTitle('Cover'));

    // One <img> from the ImageStrip thumbnail, one from the now-open lightbox.
    expect(screen.getAllByAltText('Cover')).toHaveLength(2);
  });
});
