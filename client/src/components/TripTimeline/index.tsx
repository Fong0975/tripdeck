import { useMemo } from 'react';

import type { DayPlan } from '@/types';
import { formatDayDate } from '@/utils/dayLabel';
import { buildDayTimeline } from '@/utils/timeline/buildDayTimeline';
import { computeTimelineRange } from '@/utils/timeline/timelineRange';

import DayTimelineColumn from './DayTimelineColumn';
import TimelineAxis from './TimelineAxis';
import UnscheduledSection from './UnscheduledSection';
import UntimedOverview from './UntimedOverview';

interface Props {
  days: DayPlan[];
  /** Set to false where the container already names the timeline. */
  showHeading?: boolean;
}

const AXIS_WIDTH = '3.5rem';

/**
 * Every trip day side by side against a shared vertical time axis. Fills the
 * height of its container; the day grid scrolls inside it with the day
 * headers and the axis kept in view. The grid is as wide as all its day
 * columns (`w-max`): sticky cells can only travel within their grid
 * container, so a container narrower than the columns would carry the axis
 * out of view once scrolled past its width.
 */
export default function TripTimeline({ days, showHeading = true }: Props) {
  const timelines = useMemo(() => days.map(buildDayTimeline), [days]);
  const range = useMemo(() => computeTimelineRange(timelines), [timelines]);
  const hasUnscheduled = timelines.some(t => t.unscheduled.length > 0);

  return (
    <section
      aria-label='行程時間軸'
      className='flex min-h-0 w-full flex-1 flex-col'
    >
      {showHeading && (
        <h2 className='px-5 pt-4 pb-5 text-base font-semibold text-foreground'>
          行程時間軸
        </h2>
      )}

      {days.length === 0 ? (
        <p className='px-5 pb-6 text-muted-foreground'>尚無行程可顯示</p>
      ) : !range ? (
        <UntimedOverview days={days} />
      ) : (
        <div className='min-h-0 flex-1 overflow-auto'>
          <div
            className='grid w-max min-w-full'
            style={{
              gridTemplateColumns: `${AXIS_WIDTH} repeat(${days.length}, minmax(15rem, 1fr))`,
            }}
          >
            <div className='sticky top-0 left-0 z-30 border-b border-border bg-card' />
            {timelines.map(({ day }, i) => (
              <div
                key={day.id}
                style={{ gridColumn: i + 2, gridRow: 1 }}
                // Below `lg` the header is one row, day first, to leave the
                // height to the grid.
                className='sticky top-0 z-20 border-b border-l border-border bg-card px-3 py-2 text-center max-lg:flex max-lg:flex-row-reverse max-lg:items-baseline max-lg:justify-center max-lg:gap-2 max-lg:py-1'
              >
                <p className='text-xs text-muted-foreground'>
                  {formatDayDate(day.date, 'M/d (EEE)')}
                </p>
                <p className='text-lg font-semibold text-foreground max-lg:text-sm'>
                  Day {day.day}
                </p>
              </div>
            ))}

            {hasUnscheduled && (
              <>
                <div
                  style={{ gridColumn: 1, gridRow: 2 }}
                  className='sticky left-0 z-10 bg-card px-1 pt-2 text-right text-xs text-muted-foreground'
                >
                  未排時間
                </div>
                {timelines.map(({ day, unscheduled }, i) => (
                  <div
                    key={day.id}
                    style={{ gridColumn: i + 2, gridRow: 2 }}
                    className='border-b border-l border-border'
                  >
                    {unscheduled.length > 0 && (
                      <UnscheduledSection attractions={unscheduled} />
                    )}
                  </div>
                ))}
              </>
            )}

            <div
              style={{ gridColumn: 1, gridRow: 3 }}
              className='sticky left-0 z-10 bg-card'
            >
              <TimelineAxis range={range} />
            </div>
            {timelines.map((timeline, i) => (
              <DayTimelineColumn
                key={timeline.day.id}
                timeline={timeline}
                range={range}
                column={i + 2}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
