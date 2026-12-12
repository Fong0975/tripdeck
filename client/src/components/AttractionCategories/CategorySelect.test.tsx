import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AttractionCategoriesContext } from './AttractionCategoriesContext';
import CategorySelect from './CategorySelect';

const value = {
  categories: [{ id: 1, name: '餐廳', emoji: '🍜', sortOrder: 0 }],
  reload: vi.fn(),
};

describe('CategorySelect', () => {
  it.each([
    { from: null, choose: '🍜 餐廳', expected: 1 },
    { from: 1, choose: '未分類', expected: null },
  ])(
    'reports $expected when $choose is chosen',
    async ({ from, choose, expected }) => {
      const onChange = vi.fn();
      render(
        <AttractionCategoriesContext.Provider value={value}>
          <CategorySelect value={from} onChange={onChange} />
        </AttractionCategoriesContext.Provider>,
      );

      await userEvent
        .setup()
        .selectOptions(screen.getByLabelText('分類'), choose);

      expect(onChange).toHaveBeenCalledWith(expected);
    },
  );
});
