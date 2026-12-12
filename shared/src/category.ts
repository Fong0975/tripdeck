/** A user-defined kind of attraction (e.g. 餐廳), shared by every trip. */
export interface AttractionCategory {
  id: number;
  name: string;
  /** A single emoji (one grapheme cluster) shown next to attraction names. */
  emoji: string;
  /** Position in the category list; categories are returned in this order. */
  sortOrder: number;
}

/** Request body of `POST /api/attraction-categories`. */
export interface CreateAttractionCategoryBody {
  name: string;
  emoji: string;
}

/** Request body of `PUT /api/attraction-categories/:categoryId`. */
export interface UpdateAttractionCategoryBody {
  name: string;
  emoji: string;
}

/** Request body of `PATCH /api/attraction-categories/order`. */
export interface ReorderAttractionCategoriesBody {
  /** Every category id, in the new order. */
  orderedIds: number[];
}

/** Categories seeded into a freshly created database, in display order. */
export const DEFAULT_ATTRACTION_CATEGORIES = [
  { name: '景點', emoji: '📍' },
  { name: '餐廳', emoji: '🍽️' },
  { name: '住宿', emoji: '🏨' },
] as const;

/**
 * Returns whether `value` is exactly one user-perceived character, so an
 * emoji made of several code points (flags, ZWJ sequences) counts as one.
 *
 * @param value - Text to check.
 */
export function isSingleGrapheme(value: string): boolean {
  return [...new Intl.Segmenter().segment(value)].length === 1;
}
