/**
 * The app's route motif: a dashed line between two nodes, filling the free
 * width of its flex row. Purely decorative.
 */
export default function RouteLine() {
  return (
    <span aria-hidden className='flex min-w-8 flex-1 items-center'>
      <span className='size-1.5 shrink-0 rounded-full bg-primary/50' />
      <span className='flex-1 border-t border-dashed border-muted-foreground/40' />
      <span className='size-1.5 shrink-0 rounded-full bg-primary/50' />
    </span>
  );
}
