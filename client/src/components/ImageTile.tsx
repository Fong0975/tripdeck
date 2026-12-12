import { Star, Trash2 } from 'lucide-react';

import IconButton from '@/components/ui/IconButton';
import type { CoverTileState } from '@/utils/tripCover';

interface Props {
  src: string;
  title: string;
  /** Accessible name and tooltip of the remove button. */
  removeLabel: string;
  onRemove: () => void;
  removeDisabled?: boolean;
  /** When provided, the thumbnail becomes a button that opens the image. */
  onOpen?: () => void;
  /** When provided, the image can be chosen as the home page cover. */
  cover?: CoverTileState;
}

/**
 * One thumbnail of an image grid: the picture, its title revealed on hover and
 * a remove button that is also revealed by keyboard focus. With `cover`, it
 * also marks the home page image and offers to choose it.
 */
export default function ImageTile({
  src,
  title,
  removeLabel,
  onRemove,
  removeDisabled = false,
  onOpen,
  cover,
}: Props) {
  const thumbnail = (
    <img src={src} alt={title} className='h-24 w-full object-cover' />
  );

  return (
    <div className='group overflow-hidden rounded-lg border border-border'>
      <div className='relative'>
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
        {cover?.isCover && (
          <span className='pointer-events-none absolute top-1 left-1 rounded-md bg-black/60 px-1.5 py-0.5 text-xs font-medium text-white'>
            首頁圖片
          </span>
        )}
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
      {cover && (
        <button
          type='button'
          onClick={cover.onToggle}
          aria-pressed={cover.pinned}
          className='flex w-full items-center justify-center gap-1 border-t border-border py-1.5 text-xs text-muted-foreground hover:bg-accent focus-visible:-outline-offset-2 aria-pressed:font-medium aria-pressed:text-primary pointer-coarse:py-3'
        >
          <Star size={12} className={cover.pinned ? 'fill-current' : ''} />
          設為首頁圖片
        </button>
      )}
    </div>
  );
}
