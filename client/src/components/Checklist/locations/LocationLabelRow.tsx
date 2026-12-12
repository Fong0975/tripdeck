import type { LocationLabel } from '@tripdeck/shared';

import Checkbox from '@/components/ui/Checkbox';
import ReorderDeleteButtons from '@/components/ui/ReorderDeleteButtons';

interface Props {
  label: LocationLabel;
  isFirst: boolean;
  isLast: boolean;
  onToggleGroup: (showAsGroup: boolean) => void;
  onMove: (direction: -1 | 1) => void;
  onDelete: () => void;
}

/** One location label with its group toggle, order buttons and delete button. */
export default function LocationLabelRow({
  label,
  isFirst,
  isLast,
  onToggleGroup,
  onMove,
  onDelete,
}: Props) {
  return (
    <li className='flex items-center gap-2 rounded-xl border border-border px-3 py-2'>
      <span className='min-w-0 flex-1 truncate font-medium text-foreground'>
        {label.name}
      </span>
      <label className='flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground pointer-coarse:-my-2 pointer-coarse:min-h-10'>
        <Checkbox
          aria-label={`${label.name} 獨立分組`}
          checked={label.show_as_group}
          onChange={e => onToggleGroup(e.target.checked)}
        />
        獨立分組
      </label>
      <ReorderDeleteButtons
        name={label.name}
        isFirst={isFirst}
        isLast={isLast}
        onMove={onMove}
        onDelete={onDelete}
      />
    </li>
  );
}
