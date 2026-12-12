import type { UploadedImage } from '@/types';

/**
 * A home page cover choice over images identified by `K`: the id of an
 * uploaded image, or anything that identifies one not uploaded yet.
 */
export type CoverChoice<K> = 'auto' | 'random' | K;

/** The cover choice of an image editor and how to change it. */
export interface CoverControl<K> {
  choice: CoverChoice<K>;
  onChange: (choice: CoverChoice<K>) => void;
}

/** How one image of an editor relates to the cover. */
export interface CoverTileState {
  /** Whether this image is the one the home page shows. */
  isCover: boolean;
  /** Whether this image was chosen, rather than shown automatically. */
  pinned: boolean;
  /** Chooses this image, or goes back to automatic when already chosen. */
  onToggle: () => void;
}

export const imageId = (image: UploadedImage): number => image.id;

/**
 * Drops a choice whose image is gone.
 *
 * @param items - The images that can be chosen.
 * @param choice - The current choice.
 * @param keyOf - Identifies an image.
 * @returns `choice`, or `'auto'` when it names none of `items`.
 */
export function normalizeCover<T, K>(
  items: T[],
  choice: CoverChoice<K>,
  keyOf: (item: T) => K,
): CoverChoice<K> {
  if (choice === 'auto' || choice === 'random') {
    return choice;
  }
  return items.some(item => keyOf(item) === choice) ? choice : 'auto';
}

/**
 * Picks the image to show as cover: the chosen one, else the first.
 *
 * @param items - The images that can be chosen.
 * @param choice - The current choice.
 * @param keyOf - Identifies an image.
 * @returns The image, or `undefined` when a random photo should be shown.
 */
export function resolveCover<T, K>(
  items: T[],
  choice: CoverChoice<K>,
  keyOf: (item: T) => K,
): T | undefined {
  if (choice === 'random') {
    return undefined;
  }
  return items.find(item => keyOf(item) === choice) ?? items[0];
}

/**
 * Builds the cover state of one image in an editor.
 *
 * @param items - Every image in the editor.
 * @param item - The image to describe.
 * @param control - The editor's cover choice.
 * @param keyOf - Identifies an image.
 * @returns The state its thumbnail renders.
 */
export function coverTileState<T, K>(
  items: T[],
  item: T,
  { choice, onChange }: CoverControl<K>,
  keyOf: (item: T) => K,
): CoverTileState {
  const key = keyOf(item);
  const pinned = choice === key;
  return {
    isCover: resolveCover(items, choice, keyOf) === item,
    pinned,
    onToggle: () => onChange(pinned ? 'auto' : key),
  };
}
