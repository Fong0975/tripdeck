import { Briefcase, PlaneTakeoff, Plus } from 'lucide-react';

import TripCard from '@/components/TripCard';
import Button from '@/components/ui/Button';
import LoadingIndicator from '@/components/ui/LoadingIndicator';
import RetryableError from '@/components/ui/RetryableError';
import type { Trip } from '@/types';

interface Props {
  trips: Trip[];
  loading: boolean;
  /** Whether the last load failed; shown instead of the empty state. */
  loadError?: boolean;
  onRetry?: () => void;
  onAdd: () => void;
  onDelete: (id: number) => void;
  onEdit: (trip: Trip) => void;
  onOpenTemplate: () => void;
}

export default function TripList({
  trips,
  loading,
  loadError = false,
  onRetry,
  onAdd,
  onDelete,
  onEdit,
  onOpenTemplate,
}: Props) {
  return (
    <main className='mx-auto max-w-7xl px-4 pt-6 pb-20 sm:pt-8'>
      <div className='mb-6 flex flex-wrap items-center justify-between gap-3'>
        <h1 className='text-2xl font-semibold text-foreground'>我的旅程</h1>
        <div className='ml-auto flex flex-wrap items-center justify-end gap-2'>
          <Button variant='secondary' onClick={onOpenTemplate}>
            <Briefcase size={18} />
            行李清單模板
          </Button>
          <Button onClick={onAdd}>
            <Plus size={18} />
            新增旅程
          </Button>
        </div>
      </div>

      {loading ? (
        <div className='py-24 text-center'>
          <LoadingIndicator />
        </div>
      ) : loadError && trips.length === 0 && onRetry ? (
        <RetryableError
          message='載入旅程列表失敗，請稍後再試'
          onRetry={onRetry}
          className='py-24'
        />
      ) : trips.length === 0 ? (
        <div className='py-24 text-center'>
          <PlaneTakeoff
            size={40}
            strokeWidth={1.5}
            aria-hidden
            className='mx-auto mb-4 text-muted-foreground'
          />
          <p className='text-muted-foreground'>
            還沒有旅程，按「新增旅程」開始規劃
          </p>
        </div>
      ) : (
        <div className='grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3'>
          {trips.map(trip => (
            <TripCard
              key={trip.id}
              trip={trip}
              onDelete={onDelete}
              onEdit={onEdit}
            />
          ))}
        </div>
      )}
    </main>
  );
}
