import type { ReactNode } from 'react';

interface Props {
  /** Id of the panel, referenced by the tab's `aria-controls`. */
  id: string;
  open: boolean;
  /** Keeps the panel out of the tab order and hides it from assistive tech. */
  inert: boolean;
  /**
   * From the `lg` breakpoint upwards the wrapper disappears
   * (`display: contents`) and the panel becomes a plain grid item of the
   * planner layout, with no tab and no sliding.
   */
  columnFromLg?: boolean;
  /** Extra classes for the panel: its padding, scrolling and column styling. */
  panelClassName?: string;
  /** The tab attached to the drawer's right edge; stays visible when collapsed. */
  tab: ReactNode;
  children: ReactNode;
}

/**
 * A panel that slides in from the left edge of the planner body, with a tab
 * on its right edge that stays visible while it is collapsed. An open drawer
 * is raised above a collapsed one.
 *
 * The frame is 1.25rem wider than the body: the tab's touch area is wider
 * than its visible button, so the extra width (clipped by the body) brings
 * the button up to the right screen edge when the drawer is open without
 * moving it when collapsed.
 */
export default function PlannerDrawer({
  id,
  open,
  inert,
  columnFromLg = false,
  panelClassName = '',
  tab,
  children,
}: Props) {
  return (
    <div
      className={`pointer-events-none absolute inset-y-0 left-0 flex w-[calc(100%+1.25rem)] transition-transform duration-200 ${
        columnFromLg ? 'lg:contents' : ''
      } ${open ? 'z-50 translate-x-0' : 'z-40 translate-x-[calc(3.5rem-100%)]'}`}
    >
      <aside
        id={id}
        inert={inert}
        className={`h-full min-w-0 flex-1 bg-background shadow-xl ${panelClassName} ${
          open ? 'pointer-events-auto' : ''
        }`}
      >
        {children}
      </aside>
      {tab}
    </div>
  );
}
