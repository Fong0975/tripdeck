import type { AttractionCategory } from '@tripdeck/shared';

import type { Attraction } from '@/types';

export interface AttractionGroup {
  /** Null for the uncategorized group. */
  category: AttractionCategory | null;
  attractions: Attraction[];
}

/**
 * Splits attractions into one group per category, in category order, with the
 * uncategorized ones (including unknown category ids) last. Empty groups are
 * left out and each group keeps the attractions' relative order.
 */
export function groupByCategory(
  attractions: readonly Attraction[],
  categories: readonly AttractionCategory[],
): AttractionGroup[] {
  const knownIds = new Set(categories.map(category => category.id));
  const groups: AttractionGroup[] = [
    ...categories.map(category => ({
      category,
      attractions: attractions.filter(a => a.categoryId === category.id),
    })),
    {
      category: null,
      attractions: attractions.filter(
        a => a.categoryId === null || !knownIds.has(a.categoryId),
      ),
    },
  ];
  return groups.filter(group => group.attractions.length > 0);
}
