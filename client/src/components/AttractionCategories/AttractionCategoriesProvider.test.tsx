import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getAttractionCategories } from '@/utils/storage';

import { useAttractionCategoryList } from './AttractionCategoriesContext';
import { AttractionCategoriesProvider } from './AttractionCategoriesProvider';

vi.mock('@/utils/storage');

const wrapper = ({ children }: { children: ReactNode }) => (
  <AttractionCategoriesProvider>{children}</AttractionCategoriesProvider>
);

const stored = [{ id: 1, name: '餐廳', emoji: '🍜', sortOrder: 0 }];

beforeEach(() => {
  vi.mocked(getAttractionCategories).mockResolvedValue(stored);
});

describe('useAttractionCategoryList', () => {
  it('yields an empty list without a provider', () => {
    const { result } = renderHook(() => useAttractionCategoryList());

    expect(result.current.categories).toEqual([]);
  });
});

describe('AttractionCategoriesProvider', () => {
  it('shares the loaded categories and reloads them on demand', async () => {
    const { result } = renderHook(() => useAttractionCategoryList(), {
      wrapper,
    });
    await waitFor(() => expect(result.current.categories).toEqual(stored));
    vi.mocked(getAttractionCategories).mockResolvedValue([]);

    await act(() => result.current.reload());

    expect(result.current.categories).toEqual([]);
  });

  it('keeps an empty list when loading fails', async () => {
    vi.mocked(getAttractionCategories).mockRejectedValue(new Error('boom'));

    const { result } = renderHook(() => useAttractionCategoryList(), {
      wrapper,
    });

    await waitFor(() => expect(getAttractionCategories).toHaveBeenCalled());
    expect(result.current.categories).toEqual([]);
  });
});
