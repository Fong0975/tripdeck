import { ChevronDown, FileText, Images } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import ImageLightbox from '@/components/ImageLightbox';
import ImageStrip from '@/components/ImageStrip';
import useHoverTapDisclosure from '@/hooks/useHoverTapDisclosure';
import type { DayPlan } from '@/types';

import LeadingDivider from './LeadingDivider';

interface Props {
  day: DayPlan;
  /** Shown first on the row, e.g. the day's action buttons. */
  actions?: ReactNode;
  /** Shown after the actions and a divider, e.g. the day's locations. */
  children?: ReactNode;
}

/**
 * The row under a day's title: the actions, the children (the day's
 * locations), then a notes/images summary (icon counts + chevron, only when
 * the day has notes or images), each separated by a divider. The row clips
 * horizontal overflow, so a divider disappears when the item after it wraps
 * onto a new line. Hovering the summary, or tapping it on touch devices, opens
 * a drawer-style panel below the row with the full notes text and image
 * thumbnails; tapping it again or outside closes the panel.
 */
export default function DayNotesSection({ day, actions, children }: Props) {
  const { expanded, triggerProps, boundaryProps } = useHoverTapDisclosure();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const hasNotes = Boolean(day.notes?.trim());
  const images = day.images ?? [];
  const hasSummary = hasNotes || images.length > 0;
  // The panel only keeps the mouse hover alive: tapping inside it is for
  // reading and opening images, not for closing it.
  const { onPointerEnter, onPointerLeave } = triggerProps;

  return (
    <div
      className='mt-1.5 short:mt-0 short:min-w-0 short:flex-1'
      {...boundaryProps}
    >
      <div className='flex flex-wrap items-center gap-x-2 gap-y-1.5 overflow-x-clip'>
        {actions}
        {children && (
          <div className='relative'>
            <LeadingDivider />
            {children}
          </div>
        )}
        {hasSummary && (
          <div
            {...triggerProps}
            className='relative flex items-center gap-1.5 text-xs text-muted-foreground pointer-coarse:min-h-10'
          >
            <LeadingDivider />
            {hasNotes && <FileText size={12} aria-label='含備註文字' />}
            {images.length > 0 && (
              <span className='flex items-center gap-0.5'>
                <Images size={12} />
                {images.length}
              </span>
            )}
            <ChevronDown
              size={12}
              className={`transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
            />
          </div>
        )}
      </div>

      {hasSummary && (
        <div
          role='group'
          onPointerEnter={onPointerEnter}
          onPointerLeave={onPointerLeave}
          aria-label='該日備註與圖片'
          aria-hidden={!expanded}
          className={`grid overflow-hidden transition-[grid-template-rows] duration-300 ease-in-out ${
            expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
          }`}
        >
          <div className='overflow-hidden'>
            <div
              className={`mt-2 space-y-2 rounded-xl border border-border bg-muted/60 p-2 text-left shadow-inner transition-opacity duration-200 ${
                expanded ? 'opacity-100 delay-100' : 'opacity-0'
              }`}
            >
              {hasNotes && (
                <p className='text-xs whitespace-pre-wrap text-foreground'>
                  {day.notes}
                </p>
              )}
              {images.length > 0 && (
                <ImageStrip
                  size='lg'
                  images={images}
                  onOpenLightbox={() => setLightboxIndex(0)}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {lightboxIndex !== null && (
        <ImageLightbox
          images={images}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  );
}
