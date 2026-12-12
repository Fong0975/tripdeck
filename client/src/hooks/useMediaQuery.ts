import { useSyncExternalStore } from 'react';

/**
 * Tracks whether a CSS media query currently matches.
 *
 * @param query - A media query such as `(min-width: 1024px)`.
 * @returns True while the query matches; false during server rendering.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    onChange => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
