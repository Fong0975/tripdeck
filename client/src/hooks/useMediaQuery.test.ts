import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useMediaQuery } from './useMediaQuery';

/**
 * Installs a `window.matchMedia` whose single query result can be flipped,
 * notifying the listeners the hook registered.
 */
function mockMatchMedia(initial: boolean) {
  let matches = initial;
  const listeners = new Set<() => void>();
  const addEventListener = vi.fn((_: string, listener: () => void) => {
    listeners.add(listener);
  });
  const removeEventListener = vi.fn((_: string, listener: () => void) => {
    listeners.delete(listener);
  });
  const matchMedia = vi.fn((query: string) => ({
    get matches() {
      return matches;
    },
    media: query,
    addEventListener,
    removeEventListener,
  }));
  vi.spyOn(window, 'matchMedia').mockImplementation(
    matchMedia as unknown as typeof window.matchMedia,
  );
  return {
    matchMedia,
    addEventListener,
    removeEventListener,
    listeners,
    setMatches(next: boolean) {
      matches = next;
      listeners.forEach(listener => listener());
    },
  };
}

describe('useMediaQuery', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([{ matches: true }, { matches: false }])(
    'returns the current match ($matches) for the query',
    ({ matches }) => {
      const media = mockMatchMedia(matches);

      const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'));

      expect(result.current).toBe(matches);
      expect(media.matchMedia).toHaveBeenCalledWith('(min-width: 1024px)');
    },
  );

  it('updates when the media query result changes', () => {
    const media = mockMatchMedia(false);
    const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'));

    act(() => media.setMatches(true));
    expect(result.current).toBe(true);

    act(() => media.setMatches(false));
    expect(result.current).toBe(false);
  });

  it('stops listening when unmounted', () => {
    const media = mockMatchMedia(false);
    const { unmount } = renderHook(() => useMediaQuery('(min-width: 1024px)'));
    expect(media.listeners.size).toBe(1);

    unmount();

    expect(media.removeEventListener).toHaveBeenCalledWith(
      'change',
      expect.any(Function),
    );
    expect(media.listeners.size).toBe(0);
  });
});
