import { format, parseISO } from 'date-fns';
import { zhTW } from 'date-fns/locale/zh-TW';
import { MapPin, Calendar, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import type { Trip } from '@/types';
import { getTripTotalDays } from '@/utils/date';

import ConfirmDialog from './ui/ConfirmDialog';
import IconButton from './ui/IconButton';

interface Props {
  trip: Trip;
  onDelete: (id: number) => void;
  onEdit: (trip: Trip) => void;
}

export default function TripCard({ trip, onDelete, onEdit }: Props) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const totalDays = getTripTotalDays(trip);

  const formatDate = (iso: string) =>
    format(parseISO(iso), 'yyyy/MM/dd', { locale: zhTW });

  return (
    <div className='group relative card-hover overflow-hidden rounded-2xl border border-border bg-card p-6 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-primary'>
      {/* Glow accent */}
      <div
        className='pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100'
        style={{
          background:
            'radial-gradient(circle at 50% 0%, hsl(var(--primary) / 0.1) 0%, transparent 70%)',
        }}
      />

      <div className='relative'>
        <div className='mb-3 flex items-start justify-between'>
          <h3 className='pr-8 text-lg leading-tight font-bold text-foreground pointer-coarse:pr-20'>
            {/* The pseudo element stretches the link over the card, past its p-6. */}
            <Link
              to={`/trip/${trip.id}`}
              className='after:absolute after:-inset-6 focus-visible:outline-hidden'
            >
              {trip.title}
            </Link>
          </h3>
          <div className='absolute top-0 right-0 z-10 flex gap-1 pointer-coarse:-top-2 pointer-coarse:-right-2'>
            <IconButton
              label='編輯旅程'
              size='sm'
              onClick={() => onEdit(trip)}
              className='group-focus-within:opacity-100 group-hover:opacity-100 can-hover:opacity-0'
            >
              <Pencil size={16} />
            </IconButton>
            <IconButton
              label='刪除旅程'
              tone='danger'
              size='sm'
              onClick={() => setShowDeleteConfirm(true)}
              className='group-focus-within:opacity-100 group-hover:opacity-100 can-hover:opacity-0'
            >
              <Trash2 size={16} />
            </IconButton>
          </div>
        </div>

        {trip.destination && (
          <div className='mb-3 flex items-center gap-1.5 text-sm text-muted-foreground'>
            <MapPin size={14} />
            <span>{trip.destination}</span>
          </div>
        )}

        <div className='mb-4 flex items-center gap-1.5 text-sm text-muted-foreground'>
          <Calendar size={14} />
          <span>
            {formatDate(trip.startDate)} – {formatDate(trip.endDate)}
          </span>
        </div>

        {trip.description && (
          <p className='mb-4 line-clamp-2 text-sm text-muted-foreground'>
            {trip.description}
          </p>
        )}

        <div className='flex items-center justify-between'>
          <span className='rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary'>
            {totalDays} 天
          </span>
          <span className='text-xs text-muted-foreground opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100'>
            點擊進入 →
          </span>
        </div>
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
