import { describe, expect, it } from 'vitest';

import { makeAttraction } from '@/test-utils/fixtures';

import { groupByCategory } from './groupByCategory';

const categories = [
  { id: 2, name: '餐廳', emoji: '🍜', sortOrder: 0 },
  { id: 1, name: '景點', emoji: '📍', sortOrder: 1 },
];

describe('groupByCategory', () => {
  it.each([
    { name: 'no attractions', cards: [], expected: [] },
    {
      name: 'category order with uncategorized and unknown ids last',
      cards: [
        [10, null],
        [11, 1],
        [12, 2],
        [13, 9],
        [14, 1],
      ],
      expected: [
        ['餐廳', [12]],
        ['景點', [11, 14]],
        [null, [10, 13]],
      ],
    },
  ])('groups $name', ({ cards, expected }) => {
    const attractions = cards.map(([id, categoryId]) =>
      makeAttraction({ id: id as number, categoryId }),
    );

    const groups = groupByCategory(attractions, categories);

    expect(
      groups.map(group => [
        group.category?.name ?? null,
        group.attractions.map(a => a.id),
      ]),
    ).toEqual(expected);
  });
});
