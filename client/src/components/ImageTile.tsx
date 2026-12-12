import { Trash2 } from 'lucide-react';

import IconButton from '@/components/ui/IconButton';

interface Props {
  src: string;
  title: string;
  /** Accessible name and tooltip of the remove button. */
  removeLabel: string;
  onRemove: () => void;
  removeDisabled?: boolean;
  /** When provided, the thumbnail becomes a button that opens the image. */
  onOpen?: () => void;
}

/**
 * One thumbnail of an image grid: the picture, its title revealed on hover and
 * a remove button that is also revealed by keyboard focus.
 */
export default function ImageTile({
  src,
  title,
  removeLabel,
  onRemove,
  removeDisabled = false,
  onOpen,
}: Props) {
  const thumbnail = (
    <img src={src} alt={title} className='h-24 w-full object-cover' />
  );

  return (
    <div className='group relative overflow-hidden rounded-lg border border-border'>
      {onOpen ? (
        <button
          type='button'
          onClick={onOpen}
          aria-label={`放大檢視「${title}」`}
          className='block w-full cursor-zoom-in focus-visible:-outline-offset-2'
        >
          {thumbnail}
        </button>
      ) : (
        thumbnail
      )}
      <div className='pointer-events-none absolute inset-0 flex flex-col justify-end bg-linear-to-t from-black/60 to-transparent p-2 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100'>
        <p className='truncate text-xs font-medium text-white'>{title}</p>
      </div>
      <IconButton
        label={removeLabel}
        tone='overlay'
        size='xs'
        onClick={onRemove}
        disabled={removeDisabled}
        className='absolute top-1 right-1 group-hover:opacity-100 focus-visible:opacity-100 can-hover:opacity-0'
      >
        <Trash2 size={12} />
      </IconButton>
    </div>
  );
}
