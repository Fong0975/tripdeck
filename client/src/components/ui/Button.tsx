import type { ComponentProps } from 'react';

const VARIANTS = {
  primary: 'bg-primary text-primary-foreground enabled:hover:bg-primary/90',
  secondary: 'border border-border text-foreground enabled:hover:bg-accent',
  ghost: 'text-muted-foreground enabled:hover:text-foreground',
  destructive:
    'bg-destructive text-destructive-foreground enabled:hover:bg-destructive/90',
  'destructive-outline':
    'border border-border text-destructive enabled:hover:bg-destructive/10',
  dashed:
    'border border-dashed border-border text-muted-foreground enabled:hover:border-primary enabled:hover:bg-primary/5 enabled:hover:text-primary',
} as const;

const SIZES = {
  sm: 'px-3 py-1.5',
  md: 'px-4 py-2',
} as const;

interface Props extends ComponentProps<'button'> {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
}

/**
 * The shared text button. `className` is for layout (width, margin, position);
 * colours and padding come from `variant` and `size`.
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={`enabled:active:scale-0.98 inline-flex items-center justify-center gap-1.5 rounded-lg text-sm font-medium transition-[color,background-color,border-color,opacity,transform] disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:min-h-10 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...rest}
    />
  );
}
