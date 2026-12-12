import { useAttractionCategoryList } from './AttractionCategoriesContext';
import { findCategory } from './categoryDisplay';

interface Props {
  categoryId: number | null;
}

/**
 * The category emoji shown before an attraction's name, announced as the
 * category name. Renders nothing for an uncategorized attraction.
 */
export default function CategoryEmoji({ categoryId }: Props) {
  const { categories } = useAttractionCategoryList();
  const category = findCategory(categories, categoryId);
  if (!category) {
    return null;
  }
  return (
    <span
      role='img'
      aria-label={category.name}
      title={category.name}
      className='mr-1'
    >
      {category.emoji}
    </span>
  );
}
