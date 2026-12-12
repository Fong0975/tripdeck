import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { imageUrl } from '@/api/images';
import { useEscapeToClose } from '@/hooks/useEscapeToClose';
import { usePointerSwipe } from '@/hooks/usePointerSwipe';
import type { UploadedImage } from '@/types';

interface Props {
  images: UploadedImage[];
  initialIndex: number;
  onClose: () => void;
}

/**
 * Full-screen image viewer. Several images are browsed with the side buttons,
 * the arrow keys, or by dragging the image sideways.
 */
export default function ImageLightbox({
  images,
  initialIndex,
  onClose,
}: Props) {
  const [index, setIndex] = useState(initialIndex);

  const hasPrev = index > 0;
  const hasNext = index < images.length - 1;

  const prev = () => setIndex(i => i - 1);
  const next = () => setIndex(i => i + 1);

  useEscapeToClose(onClose);

  const swipeHandlers = usePointerSwipe({
    enabled: images.length > 1,
    onSwipeLeft: () => {
      if (hasNext) {
        next();
      }
    },
    onSwipeRight: () => {
      if (hasPrev) {
        prev();
      }
    },
  });

  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && hasPrev) {
        prev();
      }
      if (e.key === 'ArrowRight' && hasNext) {
        next();
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [hasPrev, hasNext]);

  const current = images[index];

  return createPortal(
    <div className='fixed inset-0 z-60 flex items-center justify-center'>
      {/* Backdrop */}
      <div
        className='absolute inset-0 bg-black/85 backdrop-blur-xs'
        onClick={onClose}
      />

      {/* Close */}
      <button
        onClick={onClose}
        className='absolute top-4 right-4 z-10 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20'
      >
        <X size={20} />
      </button>

      {/* Prev */}
      {hasPrev && (
        <button
          onClick={e => {
            e.stopPropagation();
            prev();
          }}
          className='absolute left-4 z-20 rounded-full bg-black/50 p-2 text-white transition-colors hover:bg-black/70'
        >
          <ChevronLeft size={24} />
        </button>
      )}

      {/* Image */}
      <div
        className='relative z-10 flex max-h-[85vh] max-w-[90vw] touch-pan-y touch-pinch-zoom flex-col items-center gap-3 select-none'
        onClick={e => e.stopPropagation()}
        {...swipeHandlers}
      >
        <img
          key={current.id}
          src={imageUrl(current.filename)}
          alt={current.title}
          // The browser's own image drag would cancel the swipe.
          draggable={false}
          className='max-h-[78vh] max-w-[90vw] rounded-xl object-contain shadow-2xl'
        />
        <div className='flex items-center gap-2 text-sm text-white/80'>
          <span>{current.title}</span>
          {images.length > 1 && (
            <span className='text-white/40'>
              {index + 1} / {images.length}
            </span>
          )}
        </div>
      </div>

      {/* Next */}
      {hasNext && (
        <button
          onClick={e => {
            e.stopPropagation();
            next();
          }}
          className='absolute right-4 z-20 rounded-full bg-black/50 p-2 text-white transition-colors hover:bg-black/70'
        >
          <ChevronRight size={24} />
        </button>
      )}
    </div>,
    document.body,
  );
}
