import { Copy, MapPin, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';

import CategoryEmoji from '@/components/AttractionCategories/CategoryEmoji';
import type { Attraction } from '@/types';

import ConfirmDialog from '../ui/ConfirmDialog';
import IconButton from '../ui/IconButton';

interface AttractionCardHeaderProps {
  attraction: Attraction;
  onEdit: (attraction: Attraction) => void;
  onDelete: (id: number) => void;
  onDuplicate?: (attraction: Attraction) => void;
}

/**
 * Title row of an attraction card with its edit, duplicate and delete
 * actions. The title wraps onto several lines when narrow, and the actions
 * drop to their own line below it when they no longer fit beside it.
 */
export default function AttractionCardHeader({
  attraction,
  onEdit,
  onDelete,
  onDuplicate,
}: AttractionCardHeaderProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  return (
    <div className='flex flex-wrap items-start justify-between gap-x-2 gap-y-1 pointer-coarse:gap-y-4'>
      <h4 className='min-w-0 flex-auto text-base font-semibold wrap-anywhere text-foreground'>
        <CategoryEmoji categoryId={attraction.categoryId} />
        {attraction.name}
        {attraction.googleMapUrl && (
          <a
            href={attraction.googleMapUrl}
            target='_blank'
            rel='noopener noreferrer'
            onClick={e => e.stopPropagation()}
            className='ml-1.5 inline-flex h-6 items-center align-top text-primary/60 transition-colors hover:text-primary pointer-coarse:-my-2 pointer-coarse:h-10 pointer-coarse:min-w-10 pointer-coarse:justify-center'
            title='Google Maps'
          >
            <MapPin size={16} />
          </a>
        )}
      </h4>
      <div className='ml-auto flex shrink-0 items-center gap-1 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:-my-2 can-hover:opacity-0'>
        <IconButton
          label='編輯'
          size='xs'
          onClick={e => {
            e.stopPropagation();
            onEdit(attraction);
          }}
        >
          <Pencil size={14} />
        </IconButton>
        {onDuplicate && (
          <IconButton
            label='複製'
            size='xs'
            onClick={e => {
              e.stopPropagation();
              onDuplicate(attraction);
            }}
          >
            <Copy size={14} />
          </IconButton>
        )}
        <IconButton
          label='刪除'
          tone='danger'
          size='xs'
          onClick={e => {
            e.stopPropagation();
            setShowDeleteConfirm(true);
          }}
        >
          <Trash2 size={14} />
        </IconButton>
      </div>

      {showDeleteConfirm && (
        <div onClick={e => e.stopPropagation()}>
          <ConfirmDialog
            title={`確定要刪除「${attraction.name}」嗎？`}
            message='刪除後將無法復原。'
            confirmLabel='刪除'
            onCancel={() => setShowDeleteConfirm(false)}
            onConfirm={() => {
              setShowDeleteConfirm(false);
              onDelete(attraction.id);
            }}
          />
        </div>
      )}
    </div>
  );
}
