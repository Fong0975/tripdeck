import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AttractionCategoriesContext } from './AttractionCategoriesContext';
import CategoryEmoji from './CategoryEmoji';

const value = {
  categories: [{ id: 1, name: '餐廳', emoji: '🍜', sortOrder: 0 }],
  reload: vi.fn(),
};

describe('CategoryEmoji', () => {
  it.each([
    { categoryId: 1, shown: true },
    { categoryId: 9, shown: false },
    { categoryId: null, shown: false },
  ])('shows category $categoryId: $shown', ({ categoryId, shown }) => {
    render(
      <AttractionCategoriesContext.Provider value={value}>
        <CategoryEmoji categoryId={categoryId} />
      </AttractionCategoriesContext.Provider>,
    );

    expect(screen.queryByRole('img', { name: '餐廳' }) !== null).toBe(shown);
  });
});
