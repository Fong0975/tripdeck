import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createPortal } from 'react-dom';
import { describe, expect, it } from 'vitest';

import useHoverTapDisclosure from './useHoverTapDisclosure';

function Harness() {
  const { expanded, toggle, triggerProps, boundaryProps } =
    useHoverTapDisclosure();

  return (
    <>
      <div {...boundaryProps}>
        <div {...triggerProps}>
          <span>area</span>
          <button type='button'>inner control</button>
          {createPortal(<span>portal content</span>, document.body)}
        </div>
        <button type='button' onClick={toggle}>
          toggle
        </button>
      </div>
      <span onClick={e => e.stopPropagation()}>outside</span>
      <output>{String(expanded)}</output>
    </>
  );
}

describe('useHoverTapDisclosure', () => {
  it('expands while the mouse is over the area, ignoring mouse clicks', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByText('area'));
    expect(screen.getByRole('status')).toHaveTextContent('true');

    await user.unhover(screen.getByText('area'));
    expect(screen.getByRole('status')).toHaveTextContent('false');
  });

  it.each([
    { target: 'area', taps: 1, expected: 'true' },
    { target: 'area', taps: 2, expected: 'false' },
    { target: 'inner control', taps: 1, expected: 'false' },
    { target: 'portal content', taps: 1, expected: 'false' },
    { target: 'toggle', taps: 1, expected: 'true' },
    { target: 'toggle', taps: 2, expected: 'false' },
  ])(
    'is $expected after tapping "$target" $taps time(s)',
    async ({ target, taps, expected }) => {
      const user = userEvent.setup();
      render(<Harness />);

      for (let tap = 0; tap < taps; tap += 1) {
        await user.pointer({
          keys: '[TouchA]',
          target: screen.getByText(target),
        });
      }

      expect(screen.getByRole('status')).toHaveTextContent(expected);
    },
  );

  it.each([
    { pointer: '[TouchA]', target: 'outside', expected: 'false' },
    { pointer: '[TouchA]', target: 'inner control', expected: 'true' },
    { pointer: '[TouchA]', target: 'portal content', expected: 'true' },
    { pointer: '[MouseLeft]', target: 'outside', expected: 'true' },
  ])(
    'is $expected after $pointer on "$target" while expanded',
    async ({ pointer, target, expected }) => {
      const user = userEvent.setup();
      render(<Harness />);

      await user.pointer({
        keys: '[TouchA]',
        target: screen.getByText('toggle'),
      });
      await user.pointer({ keys: pointer, target: screen.getByText(target) });

      expect(screen.getByRole('status')).toHaveTextContent(expected);
    },
  );

  it.each([
    { target: 'outside', expected: 'false' },
    { target: 'inner control', expected: 'true' },
    { target: 'portal content', expected: 'true' },
  ])(
    'is $expected after dragging from "$target" while expanded',
    async ({ target, expected }) => {
      const user = userEvent.setup();
      render(<Harness />);

      await user.pointer({
        keys: '[TouchA]',
        target: screen.getByText('toggle'),
      });
      fireEvent.pointerDown(screen.getByText(target));
      fireEvent.touchMove(screen.getByText(target));

      expect(screen.getByRole('status')).toHaveTextContent(expected);
    },
  );
});
