import { useId, type ReactNode } from 'react';

import useHoverTapDisclosure from '@/hooks/useHoverTapDisclosure';

/** One selectable entry of a {@link HoverMenu}. */
export interface HoverMenuItem {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  title?: string;
}

/** A run of related entries, separated from its neighbours by a divider. */
export interface HoverMenuSection {
  /** Heading shown above the entries. */
  title?: string;
  items: HoverMenuItem[];
}

interface Props {
  /** Accessible name of the trigger button. */
  ariaLabel: string;
  /** Content of the trigger button (icon and/or text). */
  trigger: ReactNode;
  /** Sizing and shape classes for the trigger button. */
  triggerClassName?: string;
  sections: HoverMenuSection[];
  /** Which edge of the trigger the dropdown aligns to. */
  align?: 'left' | 'right';
}

/**
 * Button whose dropdown menu shows on hover, while the button has focus
 * (keyboard), or after a tap (touch). Hover and focus are pure CSS
 * (`group-hover` / `group-focus-within`), so the trigger content can react to
 * them through the `group` classes. Tapping needs state because iOS neither
 * focuses a tapped button nor applies hover styles.
 */
export default function HoverMenu({
  ariaLabel,
  trigger,
  triggerClassName = 'rounded-lg p-2',
  sections,
  align = 'right',
}: Props) {
  const headingId = useId();
  const { expanded, collapse, triggerProps, boundaryProps } =
    useHoverTapDisclosure();

  const handleSelect = (action: () => void) => {
    // Releases focus so the focus-within dropdown closes after a choice.
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    collapse();
    action();
  };

  return (
    <div className='group relative' {...boundaryProps}>
      <button
        {...triggerProps}
        type='button'
        aria-label={ariaLabel}
        aria-haspopup='menu'
        className={`text-muted-foreground transition-colors group-focus-within:bg-accent group-focus-within:text-foreground hover:bg-accent hover:text-foreground focus:outline-hidden pointer-coarse:flex pointer-coarse:min-h-10 pointer-coarse:min-w-10 pointer-coarse:items-center pointer-coarse:justify-center ${triggerClassName}`}
      >
        {trigger}
      </button>

      <div
        data-testid='hover-menu-dropdown'
        className={`absolute top-full z-20 w-max min-w-36 pt-1.5 group-focus-within:block group-hover:block ${
          expanded ? 'block' : 'hidden'
        } ${align === 'right' ? 'right-0' : 'left-0'}`}
      >
        <div
          role='menu'
          className='rounded-lg border border-border bg-card p-1 text-card-foreground shadow-md'
        >
          {sections.map((section, index) => (
            <div
              key={section.title ?? index}
              role='group'
              aria-labelledby={
                section.title ? `${headingId}-${index}` : undefined
              }
              className={index > 0 ? 'mt-1 border-t border-border pt-1' : ''}
            >
              {section.title && (
                <p
                  id={`${headingId}-${index}`}
                  className='px-3 pt-1.5 pb-1 text-xs font-semibold text-muted-foreground'
                >
                  {section.title}
                </p>
              )}
              {section.items.map(item => (
                <button
                  key={item.label}
                  type='button'
                  role='menuitem'
                  title={item.title}
                  disabled={item.disabled}
                  onClick={() => handleSelect(item.onSelect)}
                  className='flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors enabled:hover:bg-accent disabled:opacity-50 pointer-coarse:min-h-10'
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
