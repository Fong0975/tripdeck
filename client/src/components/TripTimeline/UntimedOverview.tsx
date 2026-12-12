import { Clock } from 'lucide-react';

import CategoryEmoji from '@/components/AttractionCategories/CategoryEmoji';
import type { DayPlan } from '@/types';
import { formatDayDate } from '@/utils/dayLabel';

interface Props {
  days: DayPlan[];
}

/**
 * Shown instead of the time grid while no attraction has a usable time: a
 * hint explaining how to get a timeline, then each day as a plain card
 * listing its attractions in order.
 */
export default function UntimedOverview({ days }: Props) {
  return (
    <div className='min-h-0 flex-1 overflow-auto px-5 pb-6'>
      <div className='flex items-start gap-3 rounded-xl bg-primary/5 px-4 py-3'>
        <Clock size={18} className='mt-0.5 shrink-0 text-primary' />
        <div>
          <p className='text-sm font-semibold text-foreground'>
            尚未為任何景點設定時間
          </p>
          <p className='mt-0.5 text-sm text-muted-foreground'>
            為景點填入開始與結束時間後，就會在這裡排成時間軸。
          </p>
        </div>
      </div>

      <ul className='mt-4 flex flex-col gap-3'>
        {days.map(day => (
          <li
            key={day.id}
            className='rounded-xl border border-border bg-card p-4'
          >
            <div className='flex items-baseline gap-2'>
              <h3 className='text-base font-semibold text-foreground'>
                Day {day.day}
              </h3>
              <span className='text-xs text-muted-foreground'>
                {formatDayDate(day.date, 'M/d (EEE)')}
              </span>
            </div>
            {day.attractions.length === 0 ? (
              <p className='mt-2 text-sm text-muted-foreground'>尚無景點</p>
            ) : (
              <ol className='mt-2 flex flex-col gap-1.5'>
                {day.attractions.map((attraction, index) => (
                  <li
                    key={attraction.id}
                    className='flex items-baseline gap-2 text-sm text-foreground'
                  >
                    <span className='w-4 shrink-0 text-right text-xs text-muted-foreground'>
                      {index + 1}
                    </span>
                    <span className='min-w-0 wrap-anywhere'>
                      <CategoryEmoji categoryId={attraction.categoryId} />
                      {attraction.name}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
