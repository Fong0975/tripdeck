import type { AttractionCategory } from '@tripdeck/shared';

import type { Attraction } from '@/types';

/** The category with the given id, or undefined for null or unknown ids. */
export function findCategory(
  categories: readonly AttractionCategory[],
  categoryId: number | null,
): AttractionCategory | undefined {
  return categories.find(category => category.id === categoryId);
}

/**
 * The attraction's name prefixed with its category emoji, for places that
 * only take plain text (e.g. map marker titles).
 */
export function withCategoryEmoji(
  categories: readonly AttractionCategory[],
  attraction: Pick<Attraction, 'name' | 'categoryId'>,
): string {
  const category = findCategory(categories, attraction.categoryId);
  return category ? `${category.emoji} ${attraction.name}` : attraction.name;
}
