import type { ReactNode } from 'react';

interface Props {
  id: string;
  /** Whether the timeline is shown at all; nothing renders when it is not. */
  open: boolean;
  /**
   * Expanded over the whole planner body. Otherwise it sits on top of the
   * unscheduled column and has exactly that column's width and height.
   */
  full: boolean;
  /** The tab on the right edge, shown while expanded. */
  tab: ReactNode;
  children: ReactNode;
}

/**
 * The timeline on large screens: a single panel anchored to the planner
 * body's left edge that animates its width between the unscheduled column's
 * and the whole body, so expanding and collapsing visibly grows and shrinks
 * it from its right edge. Its height never changes: it keeps the vertical
 * inset of the unscheduled column (the body's 1.5rem padding).
 *
 * The column width mirrors the planner grid (`clamp(20rem, 32%, 30rem)`).
 */
export default function DesktopTimelinePanel({
  id,
  open,
  full,
  tab,
  children,
}: Props) {
  if (!open) {
    return null;
  }

  return (
    <div
      className={`absolute inset-y-6 left-0 z-50 flex overflow-hidden rounded-r-2xl border border-l-0 border-border bg-card transition-[width] duration-200 ${
        full ? 'w-full' : 'w-[clamp(20rem,32%,30rem)]'
      }`}
    >
      <aside
        id={id}
        className='flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden'
      >
        {children}
      </aside>
      {full && tab}
    </div>
  );
}
