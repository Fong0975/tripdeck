/**
 * A vertical divider drawn in the gap just before its `relative` parent.
 * Inside a wrapping row that clips horizontal overflow, the divider falls
 * outside the row when its parent wraps to the start of a line, so it only
 * shows between items that share a line.
 */
export default function LeadingDivider() {
  return (
    <span
      aria-hidden
      className='absolute top-1/2 -left-1 h-4 w-px -translate-y-1/2 bg-border'
    />
  );
}
