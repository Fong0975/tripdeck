import type { ComponentProps } from 'react';

const TONES = {
  default:
    'text-muted-foreground enabled:hover:bg-accent enabled:hover:text-foreground',
  danger:
    'text-muted-foreground enabled:hover:bg-destructive/10 enabled:hover:text-destructive',
  primary: 'text-primary enabled:hover:bg-primary/10',
  overlay: 'bg-black/50 text-white enabled:hover:bg-black/70',
} as const;

const SIZES = {
  xs: 'size-6',
  sm: 'size-7',
  md: 'size-9',
} as const;

interface Props extends Omit<ComponentProps<'button'>, 'aria-label'> {
  /** Accessible name, also used as the tooltip unless `title` is given. */
  label: string;
  tone?: keyof typeof TONES;
  size?: keyof typeof SIZES;
}

/**
 * The shared icon-only button. Its hit area grows to 40px on touch devices.
 * `className` is for layout and visibility; colours come from `tone`.
 */
export default function IconButton({
  label,
  tone = 'default',
  size = 'md',
  type = 'button',
  title = label,
  className = '',
  ...rest
}: Props) {
  return (
    <button
      type={type}
      aria-label={label}
      title={title}
      className={`inline-flex shrink-0 items-center justify-center rounded-lg transition-[color,background-color,opacity] disabled:cursor-not-allowed disabled:opacity-30 pointer-coarse:size-10 ${TONES[tone]} ${SIZES[size]} ${className}`}
      {...rest}
    />
  );
}
