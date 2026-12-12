import DayMapPanel, { type DayMapPanelProps } from './DayMapPanel';

/**
 * The trip map under its own heading, for showing beside the planner. Fills
 * the flex column it is placed in.
 */
export default function DayMapSection(props: DayMapPanelProps) {
  return (
    <section aria-label='行程地圖' className='flex min-h-0 flex-1 flex-col'>
      <h2 className='px-5 pt-4 pb-2 text-base font-semibold text-foreground'>
        行程地圖
      </h2>
      <DayMapPanel {...props} />
    </section>
  );
}
