import { Images } from 'lucide-react';

import { imageUrl } from '@/api/images';
import type { UploadedImage } from '@/types';

const SIZE_CLASSES = {
  sm: {
    wrapper: 'mt-2',
    row: '-space-x-2',
    thumb: 'size-7 border-2 border-card',
  },
  lg: {
    wrapper: 'mt-1',
    row: 'gap-1.5',
    thumb: 'size-24 border border-border',
  },
} as const;

interface ImageStripProps {
  images: UploadedImage[];
  onOpenLightbox: () => void;
  /** Thumbnail size: `sm` is a compact chip, `lg` is large and spaced out enough to recognise each picture. */
  size?: keyof typeof SIZE_CLASSES;
}

/** Renders up to 3 overlapping image thumbnails plus an overflow count, opening the lightbox on click. */
export default function ImageStrip({
  images,
  onOpenLightbox,
  size = 'sm',
}: ImageStripProps) {
  const { wrapper, row, thumb } = SIZE_CLASSES[size];
  return (
    <button
      type='button'
      onClick={e => {
        e.stopPropagation();
        onOpenLightbox();
      }}
      className={`${wrapper} flex items-center gap-1.5 transition-opacity hover:opacity-80`}
    >
      <div className={`flex ${row}`}>
        {images.slice(0, 3).map(img => (
          <img
            key={img.id}
            src={imageUrl(img.filename)}
            alt={img.title}
            title={img.title}
            className={`${thumb} rounded-md object-cover`}
          />
        ))}
      </div>
      {images.length > 3 && (
        <span className='flex items-center gap-0.5 text-sm text-muted-foreground'>
          <Images size={10} />+{images.length - 3}
        </span>
      )}
    </button>
  );
}
