import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ChevronDown, ChevronUp, Clock, GripVertical } from 'lucide-react';
import { memo, useState } from 'react';

import type { Attraction } from '@/types';

import ClampedTextSection from '../ClampedTextSection';
import ImageLightbox from '../ImageLightbox';
import ImageStrip from '../ImageStrip';

import AttractionCardHeader from './AttractionCardHeader';
import AttractionReferenceLinks from './AttractionReferenceLinks';

/**
 * Outer spacing of the text sections: no bottom margin, so a section at the
 * end of the card leaves only the card's own padding below it.
 */
const SECTION_SPACING = 'mt-3';

interface Props {
  attraction: Attraction;
  onEdit: (attraction: Attraction) => void;
  onDelete: (id: number) => void;
  onDuplicate?: (attraction: Attraction) => void;
  /**
   * Starts with only the title shown and offers a button to reveal the
   * details (times, notes, nearby places, images, links).
   */
  collapsible?: boolean;
  /**
   * Shows only the title, whatever the collapsed state; used while cards are
   * being dragged so their relative order is easy to see.
   */
  compact?: boolean;
}

/**
 * Sortable card for one attraction on a day column. Memoized so it only
 * re-renders when its own props or the drag-and-drop state change.
 */
function AttractionCard({
  attraction,
  onEdit,
  onDelete,
  onDuplicate,
  collapsible = false,
  compact = false,
}: Props) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);

  const hasImages = (attraction.images ?? []).length > 0;
  const hasReferences = (attraction.referenceWebsites ?? []).length > 0;
  const hasNearby = !!attraction.nearbyAttractions?.trim();
  const showNotesBottomDivider =
    !!attraction.notes && !hasNearby && (hasImages || hasReferences);
  const hasDetails =
    !!attraction.startTime ||
    !!attraction.endTime ||
    !!attraction.notes ||
    hasNearby ||
    hasImages ||
    hasReferences;
  const showDetails = !compact && (!collapsible || expanded);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: attraction.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className='group rounded-xl border border-border bg-card p-4 shadow-xs transition-all duration-200 hover:border-primary/30 hover:shadow-md'
    >
      <div className='flex items-start gap-2'>
        {/* Drag handle */}
        <button
          {...attributes}
          {...listeners}
          className='mt-0.5 shrink-0 cursor-grab touch-none text-muted-foreground transition-colors hover:text-foreground active:cursor-grabbing'
          aria-label='拖曳排序'
        >
          <GripVertical size={16} />
        </button>

        <div className='min-w-0 flex-1'>
          <AttractionCardHeader
            attraction={attraction}
            onEdit={onEdit}
            onDelete={onDelete}
            onDuplicate={onDuplicate}
          />

          {/* Kept mounted so showing/hiding the details can animate its height. */}
          <div
            aria-hidden={!showDetails}
            inert={!showDetails}
            className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
              showDetails
                ? 'grid-rows-[1fr] opacity-100'
                : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className='min-h-0 min-w-0 overflow-hidden'>
              {(attraction.startTime || attraction.endTime) && (
                <p className='mt-1 flex items-center gap-1 text-xs text-muted-foreground'>
                  <Clock size={11} className='shrink-0' />
                  {attraction.startTime ?? '–'}
                  {' ～ '}
                  {attraction.endTime ?? '–'}
                </p>
              )}

              {attraction.notes && (
                <ClampedTextSection
                  content={attraction.notes}
                  className={SECTION_SPACING}
                  showBottomDivider={showNotesBottomDivider}
                />
              )}

              {hasNearby && (
                <ClampedTextSection
                  content={attraction.nearbyAttractions!}
                  className={SECTION_SPACING}
                  label='附近景點'
                  showBottomDivider={hasImages || hasReferences}
                />
              )}

              {hasImages && (
                <ImageStrip
                  images={attraction.images!}
                  onOpenLightbox={() => setLightboxIndex(0)}
                  size='lg'
                />
              )}

              {hasReferences && (
                <AttractionReferenceLinks
                  referenceWebsites={attraction.referenceWebsites!}
                  showTopDivider={hasImages}
                />
              )}
            </div>
          </div>
        </div>

        {collapsible && hasDetails && !compact && (
          <button
            type='button'
            onClick={() => setExpanded(open => !open)}
            aria-expanded={expanded}
            aria-label={expanded ? '收合景點詳情' : '展開景點詳情'}
            className='mt-0.5 shrink-0 rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground'
          >
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        )}
      </div>

      {lightboxIndex !== null && (
        <ImageLightbox
          images={attraction.images!}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  );
}

export default memo(AttractionCard);
