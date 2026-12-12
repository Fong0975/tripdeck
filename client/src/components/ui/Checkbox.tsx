import type { ComponentProps } from 'react';

const SIZES = {
  md: 'size-4',
  lg: 'size-5',
} as const;

interface Props extends Omit<ComponentProps<'input'>, 'type' | 'size'> {
  /** `lg` is for the tick cells of the packing table. */
  size?: keyof typeof SIZES;
}

/**
 * The shared checkbox. Wrap it in a `label` tall enough to tap, or give it an
 * `aria-label`. `className` is for layout only.
 */
export default function Checkbox({
  size = 'md',
  className = '',
  ...rest
}: Props) {
  return (
    <input
      type='checkbox'
      className={`shrink-0 accent-primary enabled:cursor-pointer ${SIZES[size]} ${className}`}
      {...rest}
    />
  );
}
