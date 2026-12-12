import FormField from '@/components/ui/FormField';
import { INPUT_CLS } from '@/components/ui/formStyles';

import { useAttractionCategoryList } from './AttractionCategoriesContext';

interface Props {
  /** The chosen category id, or null for uncategorized. */
  value: number | null;
  onChange: (categoryId: number | null) => void;
}

/** Form field that picks an attraction's category, or none. */
export default function CategorySelect({ value, onChange }: Props) {
  const { categories } = useAttractionCategoryList();

  return (
    <FormField label='分類'>
      {id => (
        <select
          id={id}
          value={value ?? ''}
          onChange={e =>
            onChange(e.target.value ? Number(e.target.value) : null)
          }
          className={INPUT_CLS}
        >
          <option value=''>未分類</option>
          {categories.map(category => (
            <option key={category.id} value={category.id}>
              {category.emoji} {category.name}
            </option>
          ))}
        </select>
      )}
    </FormField>
  );
}
