import { Pencil, Trash2 } from 'lucide-react';
import { memo, useState } from 'react';

import { getTransportModeMeta } from '@/constants/transportModes';
import type { TravelConnection } from '@/types';
import { formatDurationDisplay } from '@/utils/duration';

import ClampedTextSection from './ClampedTextSection';
import ImageLightbox from './ImageLightbox';
import ImageStrip from './ImageStrip';
import ConfirmDialog from './ui/ConfirmDialog';

/**
 * Outer spacing of the text sections: the gap above their top divider equals
 * the gap below their text, counting the item's own vertical padding.
 */
const SECTION_SPACING = 'mt-2 mb-1';

const ACTION_CLS = 'rounded-sm p-0.5 text-muted-foreground transition-colors';

interface Props {
  connection: TravelConnection;
  onEdit: (connection: TravelConnection) => void;
  onDelete: (connectionId: number) => void;
}

/**
 * Travel connection between two consecutive attractions, shown as the
 * transport mode followed by its duration in parentheses. The box background
 * and border only appear while hovered or focused. Memoized so it only
 * re-renders when its own props change.
 */
function TravelConnectionItem({ connection, onEdit, onDelete }: Props) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const durationDisplay = formatDurationDisplay(connection.duration);
  const hasRoute = !!connection.route?.trim();
  const hasNotes = !!connection.notes?.trim();
  const hasImages = (connection.images ?? []).length > 0;
  const mode = getTransportModeMeta(connection.transportMode);

  return (
    <div className='group my-1 flex items-center gap-2 px-3'>
      {/* Vertical line */}
      <div className='flex w-6 shrink-0 flex-col items-center'>
        <div className='h-3 w-px bg-border' />
        <div className='size-1.5 rounded-full bg-primary/50' />
        <div className='h-3 w-px bg-border' />
      </div>

      {/* Connection info */}
      <div
        onClick={() => onEdit(connection)}
        className='flex flex-1 cursor-pointer flex-col gap-1 rounded-lg border border-transparent px-3 py-2 text-sm transition-all focus-within:border-border focus-within:bg-muted hover:border-border hover:bg-muted'
      >
        <div className='flex items-center justify-between gap-2'>
          <span className='flex flex-wrap items-baseline gap-x-1'>
            <span>{mode.icon}</span>
            <span className='text-muted-foreground'>{mode.label}</span>
            {durationDisplay && (
              <span className="text-xs text-muted-foreground before:content-['('] after:content-[')']">
                {durationDisplay}
              </span>
            )}
          </span>
          <div className='flex shrink-0 items-center gap-1 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 can-hover:opacity-0'>
            <button
              type='button'
              onClick={e => {
                e.stopPropagation();
                onEdit(connection);
              }}
              className={`${ACTION_CLS} hover:text-foreground`}
              aria-label='編輯交通方式'
              title='編輯交通方式'
            >
              <Pencil size={12} />
            </button>
            <button
              type='button'
              onClick={e => {
                e.stopPropagation();
                setShowDeleteConfirm(true);
              }}
              className={`${ACTION_CLS} hover:text-destructive`}
              title='刪除'
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>

        {hasRoute && (
          <ClampedTextSection
            content={connection.route!}
            label='路線說明'
            className={SECTION_SPACING}
            showBottomDivider={!hasNotes && hasImages}
          />
        )}

        {hasNotes && (
          <ClampedTextSection
            content={connection.notes!}
            label='備註'
            className={SECTION_SPACING}
            markdown={false}
            showBottomDivider={hasImages}
          />
        )}

        {hasImages && (
          <ImageStrip
            images={connection.images!}
            onOpenLightbox={() => setLightboxIndex(0)}
          />
        )}
      </div>

      {lightboxIndex !== null && (
        <ImageLightbox
          images={connection.images!}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}

      {showDeleteConfirm && (
        <ConfirmDialog
          title='確定要刪除這筆交通方式嗎？'
          message='刪除後將無法復原。'
          confirmLabel='刪除'
          onCancel={() => setShowDeleteConfirm(false)}
          onConfirm={() => {
            setShowDeleteConfirm(false);
            onDelete(connection.id);
          }}
        />
      )}
    </div>
  );
}

export default memo(TravelConnectionItem);
