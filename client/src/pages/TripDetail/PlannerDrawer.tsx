import type { ReactNode } from 'react';

interface Props {
  /** Id of the panel, referenced by the `aria-controls` of its toggle. */
  id: string;
  open: boolean;
  /** Keeps the panel out of the tab order and hides it from assistive tech. */
  inert: boolean;
  /**
   * From the `lg` breakpoint upwards the wrapper disappears
   * (`display: contents`) and the panel becomes a plain grid item of the
   * planner layout, with no sliding.
   */
  columnFromLg?: boolean;
  /**
   * Opens and closes without sliding. Needed during a drag, where drop areas
   * are measured as soon as the drawer opens.
   */
  instant?: boolean;
  /** Extra classes for the panel: its padding, scrolling and column styling. */
  panelClassName?: string;
  children: ReactNode;
}

/**
 * A panel that slides in from the left and covers the planner body next to the
 * bar holding its toggle: above the bottom bar, or right of the side rail on
 * short screens. An open drawer is raised above a collapsed one; a collapsed
 * one slides beneath the rail.
 */
export default function PlannerDrawer({
  id,
  open,
  inert,
  columnFromLg = false,
  instant = false,
  panelClassName = '',
  children,
}: Props) {
  return (
    <div
      className={`pointer-events-none absolute top-0 bottom-(--planner-bar-h) left-(--planner-bar-w) flex w-[calc(100%-var(--planner-bar-w))] ${
        instant ? '' : 'transition-transform duration-200'
      } ${columnFromLg ? 'lg:contents' : ''} ${open ? 'z-50 translate-x-0' : 'z-40 -translate-x-full'}`}
    >
      <aside
        id={id}
        inert={inert}
        className={`h-full min-w-0 flex-1 bg-background ${panelClassName} ${
          open ? 'pointer-events-auto' : ''
        }`}
      >
        {children}
      </aside>
    </div>
  );
}
