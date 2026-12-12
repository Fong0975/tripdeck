import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';

import IconButton from './IconButton';

interface Props {
  /** Name of the row's entry, used in the button labels. */
  name: string;
  isFirst: boolean;
  isLast: boolean;
  onMove: (direction: -1 | 1) => void;
  onDelete: () => void;
}

/** The move up, move down and delete buttons of one row in a managed list. */
export default function ReorderDeleteButtons({
  name,
  isFirst,
  isLast,
  onMove,
  onDelete,
}: Props) {
  return (
    <>
      <IconButton
        label={`上移 ${name}`}
        size='sm'
        disabled={isFirst}
        onClick={() => onMove(-1)}
        className='pointer-coarse:-my-2'
      >
        <ArrowUp size={14} />
      </IconButton>
      <IconButton
        label={`下移 ${name}`}
        size='sm'
        disabled={isLast}
        onClick={() => onMove(1)}
        className='pointer-coarse:-my-2'
      >
        <ArrowDown size={14} />
      </IconButton>
      <IconButton
        label={`刪除 ${name}`}
        tone='danger'
        size='sm'
        onClick={onDelete}
        className='pointer-coarse:-my-2'
      >
        <Trash2 size={14} />
      </IconButton>
    </>
  );
}
