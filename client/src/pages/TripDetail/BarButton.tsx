import type { LucideIcon } from 'lucide-react';
import type { ButtonHTMLAttributes, Ref } from 'react';

/** Colours of a bar button by what it currently signals. */
const TONES = {
  idle: 'border-border text-muted-foreground hover:text-foreground',
  expanded: 'border-border bg-accent text-primary',
  highlighted: 'border-primary bg-primary/5 text-primary',
} as const;

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  tone?: keyof typeof TONES;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * One button of the small-screen planner bar: an icon beside its text, stacked
 * when the bar is a side rail on short screens.
 */
export default function BarButton({
  icon: Icon,
  tone = 'idle',
  children,
  ...rest
}: Props) {
  return (
    <button
      type='button'
      className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors aria-disabled:cursor-not-allowed aria-disabled:opacity-50 short:flex-none short:flex-col short:gap-1 short:py-3 short:text-xs ${TONES[tone]}`}
      {...rest}
    >
      <Icon size={18} aria-hidden />
      {children}
    </button>
  );
}
