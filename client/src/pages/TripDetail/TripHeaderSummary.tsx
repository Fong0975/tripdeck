import { format, parseISO } from 'date-fns';
import { zhTW } from 'date-fns/locale/zh-TW';
import { Images, MapPin, Pencil } from 'lucide-react';
import { type HTMLAttributes, useState } from 'react';

import ImageLightbox from '@/components/ImageLightbox';
import ImageStrip from '@/components/ImageStrip';
import type { Trip } from '@/types';
import { getTripTotalDays } from '@/utils/date';

interface Props {
  trip: Trip;
  expanded: boolean;
  /** Handlers that expand and collapse the drawer from the summary area. */
  triggerProps?: HTMLAttributes<HTMLElement>;
  onEdit: () => void;
}

/**
 * The collapsed summary line (title + date range/description) and its
 * hover- or tap-revealed details drawer (total days, destination, description,
 * image strip). `expanded` is owned by the parent `TripHeader` so it can be
 * shared with the edge chevron button that also toggles this drawer.
 */
export default function TripHeaderSummary({
  trip,
  expanded,
  triggerProps,
  onEdit,
}: Props) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const totalDays = getTripTotalDays(trip);
  const imageCount = trip.images?.length ?? 0;

  const dateRange = `${format(parseISO(trip.startDate), 'yyyy/MM/dd', { locale: zhTW })} – ${format(parseISO(trip.endDate), 'yyyy/MM/dd', { locale: zhTW })}`;

  const imageCountBadge = imageCount > 0 && (
    <span className='inline-flex shrink-0 items-center gap-0.5 opacity-80'>
      <Images size={11} />
      {imageCount}
    </span>
  );

  return (
    <div className='flex min-w-0 flex-1 flex-col' {...triggerProps}>
      <div className='flex min-h-9 items-center gap-2 max-sm:min-h-0'>
        <div className='flex min-w-0 flex-1 flex-col items-start gap-0 sm:flex-row sm:items-center sm:gap-3'>
          <h1 className='max-w-full min-w-0 shrink truncate text-base font-bold text-foreground sm:text-xl'>
            {trip.title}
          </h1>

          <div
            role='group'
            aria-label='旅程摘要資訊'
            aria-hidden={expanded}
            className={`grid min-w-0 overflow-hidden transition-[grid-template-columns,grid-template-rows] duration-300 ease-in-out ${
              expanded
                ? 'max-sm:grid-cols-[1fr] max-sm:grid-rows-[0fr] sm:grid-cols-[0fr]'
                : 'grid-cols-[1fr] grid-rows-[1fr]'
            }`}
          >
            <div className='min-w-0 overflow-hidden'>
              <div
                className={`flex min-w-0 shrink flex-col justify-center gap-0.5 border-border text-xs leading-tight text-muted-foreground transition-opacity duration-200 sm:border-l sm:pl-3 ${
                  expanded ? 'opacity-0' : 'opacity-100 delay-100'
                }`}
              >
                <span className='flex min-w-0 items-center gap-1'>
                  <span className='truncate'>{dateRange}</span>
                  {!trip.description && imageCountBadge}
                </span>
                {trip.description && (
                  <span className='flex min-w-0 items-center gap-1 max-sm:hidden'>
                    <span className='truncate'>{trip.description}</span>
                    {imageCountBadge}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={onEdit}
          className='flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground max-sm:hidden'
          aria-label='編輯旅程資訊'
          title='編輯旅程資訊'
        >
          <Pencil size={18} />
        </button>
      </div>

      <div
        role='group'
        aria-label='旅程詳細資訊'
        aria-hidden={!expanded}
        className={`grid overflow-hidden transition-[grid-template-rows] duration-300 ease-in-out ${
          expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        }`}
      >
        <div className='overflow-hidden'>
          <div
            className={`mt-2 flex flex-col gap-1 border-t border-border pt-2 text-sm text-muted-foreground transition-opacity duration-200 ${
              expanded ? 'opacity-100 delay-100' : 'opacity-0'
            }`}
          >
            <div className='flex items-center gap-3'>
              <span>{dateRange}</span>
              <span className='font-medium text-primary'>{totalDays} 天</span>
            </div>
            {trip.destination && (
              <span className='flex items-center gap-1'>
                <MapPin size={13} /> {trip.destination}
              </span>
            )}
            {trip.description && (
              <p className='line-clamp-2'>{trip.description}</p>
            )}
            {imageCount > 0 && (
              <ImageStrip
                size='lg'
                images={trip.images ?? []}
                onOpenLightbox={() => setLightboxIndex(0)}
              />
            )}
          </div>
        </div>
      </div>

      {lightboxIndex !== null && trip.images && (
        <ImageLightbox
          images={trip.images}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  );
}
