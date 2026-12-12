/** Shape, spacing and shadow shared by every drawer tab, so their labels get identical padding. */
export const DRAWER_TAB_BUTTON_CLASS =
  'pointer-events-auto flex flex-col items-center gap-2 rounded-r-xl border border-l-0 px-1.5 py-5 shadow-md backdrop-blur-sm transition-colors';

/**
 * Colours of a drawer tab for the panel being shown (`selected`), not shown
 * (`idle`) or not available (`disabled`).
 */
export const DRAWER_TAB_TONE = {
  selected: 'border-border bg-card text-primary',
  idle: 'border-border bg-card/95 text-muted-foreground hover:text-primary',
  disabled:
    'cursor-not-allowed border-border bg-card/95 text-muted-foreground opacity-50',
} as const;
