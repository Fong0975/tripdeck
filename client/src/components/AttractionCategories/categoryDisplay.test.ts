import { describe, expect, it } from 'vitest';

import { findCategory, withCategoryEmoji } from './categoryDisplay';

const categories = [{ id: 1, name: '餐廳', emoji: '🍜', sortOrder: 0 }];

describe('findCategory', () => {
  it.each([
    { categoryId: 1, expected: categories[0] },
    { categoryId: 9, expected: undefined },
    { categoryId: null, expected: undefined },
  ])('finds $categoryId', ({ categoryId, expected }) => {
    expect(findCategory(categories, categoryId)).toBe(expected);
  });
});

describe('withCategoryEmoji', () => {
  it.each([
    { categoryId: 1, expected: '🍜 一蘭' },
    { categoryId: null, expected: '一蘭' },
  ])('labels category $categoryId as $expected', ({ categoryId, expected }) => {
    expect(withCategoryEmoji(categories, { name: '一蘭', categoryId })).toBe(
      expected,
    );
  });
});
