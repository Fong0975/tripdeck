import { useMemo, type ReactNode } from 'react';

import { useLoadedData } from '@/hooks/useLoadedData';
import { getAttractionCategories } from '@/utils/storage';

import { AttractionCategoriesContext } from './AttractionCategoriesContext';

/**
 * Loads the attraction categories once and shares them with every view below
 * it. The list is empty until they load, or if the first load fails.
 */
export function AttractionCategoriesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { data, reload } = useLoadedData(getAttractionCategories);

  const value = useMemo(
    () => ({ categories: data ?? [], reload }),
    [data, reload],
  );

  return (
    <AttractionCategoriesContext.Provider value={value}>
      {children}
    </AttractionCategoriesContext.Provider>
  );
}
