import { describe, expect, it, vi } from 'vitest';

import { makeImage } from '@/test-utils/fixtures';

import {
  type CoverChoice,
  coverTileState,
  imageId,
  normalizeCover,
  resolveCover,
} from './tripCover';

const first = makeImage({ id: 1 });
const second = makeImage({ id: 2 });
const images = [first, second];

describe('normalizeCover', () => {
  it.each<{ choice: CoverChoice<number>; expected: CoverChoice<number> }>([
    { choice: 'auto', expected: 'auto' },
    { choice: 'random', expected: 'random' },
    { choice: 2, expected: 2 },
    { choice: 9, expected: 'auto' },
  ])('turns $choice into $expected', ({ choice, expected }) => {
    expect(normalizeCover(images, choice, imageId)).toBe(expected);
  });
});

describe('resolveCover', () => {
  it.each([
    { name: 'the first image when automatic', choice: 'auto', expected: first },
    { name: 'the chosen image', choice: 2, expected: second },
    { name: 'the first image for a gone choice', choice: 9, expected: first },
    { name: 'no image when random', choice: 'random', expected: undefined },
  ] as const)('picks $name', ({ choice, expected }) => {
    expect(resolveCover(images, choice, imageId)).toBe(expected);
  });

  it('picks nothing without images', () => {
    expect(resolveCover([], 'auto', imageId)).toBeUndefined();
  });
});

describe('coverTileState', () => {
  it.each([
    {
      name: 'the automatic cover',
      choice: 'auto',
      item: first,
      isCover: true,
      pinned: false,
      next: 1,
    },
    {
      name: 'another image',
      choice: 'auto',
      item: second,
      isCover: false,
      pinned: false,
      next: 2,
    },
    {
      name: 'the chosen image',
      choice: 2,
      item: second,
      isCover: true,
      pinned: true,
      next: 'auto',
    },
    {
      name: 'an image under a random cover',
      choice: 'random',
      item: first,
      isCover: false,
      pinned: false,
      next: 1,
    },
  ] as const)(
    'describes and toggles $name',
    ({ choice, item, isCover, pinned, next }) => {
      const onChange = vi.fn();

      const state = coverTileState(images, item, { choice, onChange }, imageId);
      state.onToggle();

      expect(state).toMatchObject({ isCover, pinned });
      expect(onChange).toHaveBeenCalledWith(next);
    },
  );
});
