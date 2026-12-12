import { format, parseISO } from 'date-fns';
import { zhTW } from 'date-fns/locale/zh-TW';
import { MapPin, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import type { Trip } from '@/types';
import { getTripStatus, getTripTotalDays } from '@/utils/date';
import { imageId, resolveCover } from '@/utils/tripCover';

import TripCover from './TripCover';
import ConfirmDialog from './ui/ConfirmDialog';
import IconButton from './ui/IconButton';
import RouteLine from './ui/RouteLine';

interface Props {
  trip: Trip;
  onDelete: (id: number) => void;
  onEdit: (trip: Trip) => void;
}

export default function TripCard({ trip, onDelete, onEdit }: Props) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const totalDays = getTripTotalDays(trip);
  const status = getTripStatus(trip);

  const formatDate = (iso: string) =>
    format(parseISO(iso), 'yyyy/MM/dd', { locale: zhTW });

  return (
    <div className='group relative overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-primary/40 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-primary'>
      <TripCover
        tripId={trip.id}
        image={resolveCover(trip.images, trip.cover, imageId)}
      />

      <div className='flex flex-col gap-2 p-4'>
        <h3 className='text-lg leading-snug font-semibold wrap-anywhere text-foreground'>
          {/* The pseudo element stretches the link over the whole card. */}
          <Link
            to={`/trip/${trip.id}`}
            className='after:absolute after:inset-0 focus-visible:outline-hidden'
          >
            {trip.title}
          </Link>
        </h3>

        {trip.destination && (
          <div className='flex items-center gap-1.5 text-sm text-muted-foreground'>
            <MapPin size={14} />
            <span>{trip.destination}</span>
          </div>
        )}

        <div className='flex items-center gap-2 text-sm text-muted-foreground tabular-nums'>
          <span>{formatDate(trip.startDate)}</span>
          <RouteLine />
          <span>{formatDate(trip.endDate)}</span>
        </div>

        {trip.description && (
          <p className='line-clamp-2 text-sm text-muted-foreground'>
            {trip.description}
          </p>
        )}

        <p className='flex items-center justify-between text-xs text-muted-foreground'>
          <span>{totalDays} 天</span>
          <span
            className={
              status.phase === 'past' ? '' : 'font-medium text-primary'
            }
          >
            {status.label}
          </span>
        </p>
      </div>

      <div className='absolute top-2 right-2 z-10 flex gap-1'>
        <IconButton
          label='編輯旅程'
          tone='overlay'
          size='sm'
          onClick={() => onEdit(trip)}
          className='group-focus-within:opacity-100 group-hover:opacity-100 can-hover:opacity-0'
        >
          <Pencil size={16} />
        </IconButton>
        <IconButton
          label='刪除旅程'
          tone='overlay'
          size='sm'
          onClick={() => setShowDeleteConfirm(true)}
          className='group-focus-within:opacity-100 group-hover:opacity-100 can-hover:opacity-0'
        >
          <Trash2 size={16} />
        </IconButton>
      </div>

      {showDeleteConfirm && (
        <ConfirmDialog
          title={`確定要刪除「${trip.title}」嗎？`}
          message='刪除後將無法復原，此旅程的所有資料都會一併移除。'
          confirmLabel='刪除'
          onCancel={() => setShowDeleteConfirm(false)}
          onConfirm={() => {
            setShowDeleteConfirm(false);
            onDelete(trip.id);
          }}
        />
      )}
    </div>
  );
}
