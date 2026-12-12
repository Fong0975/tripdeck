import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { makeJsonResponse } from '@/test-utils/fixtures';

import AboutMenu from './AboutMenu';

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(makeJsonResponse({ version: '9.9.9' })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AboutMenu', () => {
  it.each([
    { taps: 1, shown: true },
    { taps: 2, shown: false },
  ])('keeps shown=$shown after $taps tap(s)', async ({ taps, shown }) => {
    const user = userEvent.setup();
    render(<AboutMenu />);
    await screen.findByText('(API v9.9.9)');

    for (let tap = 0; tap < taps; tap += 1) {
      await user.pointer({
        keys: '[TouchA]',
        target: screen.getByRole('button', { name: '關於' }),
      });
    }

    expect(screen.getByTestId('about-menu-panel')).toHaveClass(
      shown ? 'block' : 'hidden',
    );
  });
});
