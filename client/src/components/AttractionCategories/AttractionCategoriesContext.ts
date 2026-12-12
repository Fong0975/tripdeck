import type { AttractionCategory } from '@tripdeck/shared';
import { createContext, useContext } from 'react';

export interface AttractionCategoryList {
  /** Every category, in display order. */
  categories: AttractionCategory[];
  /** Fetches the categories again after they changed. */
  reload: () => Promise<void>;
}

export const AttractionCategoriesContext =
  createContext<AttractionCategoryList>({
    categories: [],
    reload: async () => {},
  });

/**
 * Reads the attraction categories. Outside an `AttractionCategoriesProvider`
 * the list is empty.
 */
export function useAttractionCategoryList(): AttractionCategoryList {
  return useContext(AttractionCategoriesContext);
}
