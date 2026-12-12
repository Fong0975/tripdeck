import { ChevronsLeft, ChevronsRight } from 'lucide-react';

import {
  DRAWER_TAB_BUTTON_CLASS,
  DRAWER_TAB_TONE,
} from '@/components/ui/drawerTabStyles';
import VerticalLabel from '@/components/ui/VerticalLabel';

interface Props {
  /** Name of the panel, used in the visible label and the accessible name. */
  label: string;
  /** Id of the drawer this tab opens and closes. */
  controlsId: string;
  expanded: boolean;
  onToggle: () => void;
  /** Overrides the accessible name, for a tab whose action is not plain expand/collapse. */
  ariaLabel?: string;
  /** Highlights the tab as the panel currently being shown. */
  selected?: boolean;
  /** Whether the chevrons are shown; hide them when the tab does not expand or collapse anything. */
  showChevrons?: boolean;
  /**
   * Makes the tab inert and explains why in its tooltip. `aria-disabled` is
   * used so the tooltip still shows and the tab stays focusable.
   */
  disabledReason?: string;
  /** Size and placement classes of the tab's touch area. */
  className: string;
}

/**
 * A vertical tab of the large-screen planner, opening or resizing a side
 * panel. Its touch area is a transparent strip that lets touches through
 * around the visible button.
 */
export default function DrawerTab({
  label,
  controlsId,
  expanded,
  onToggle,
  ariaLabel,
  selected = false,
  showChevrons = true,
  disabledReason,
  className,
}: Props) {
  const Chevrons = expanded ? ChevronsLeft : ChevronsRight;
  const disabled = disabledReason !== undefined;
  const tone = disabled ? 'disabled' : selected ? 'selected' : 'idle';

  return (
    <div
      className={`pointer-events-none flex w-14 shrink-0 items-center ${className}`}
    >
      <button
        type='button'
        onClick={disabled ? undefined : onToggle}
        aria-disabled={disabled || undefined}
        title={disabledReason}
        aria-expanded={expanded}
        aria-controls={controlsId}
        aria-label={ariaLabel ?? (expanded ? `收合${label}` : `展開${label}`)}
        // The expanded tab sits against the clipped right edge, so the wider
        // touch size has to grow leftwards.
        className={`${DRAWER_TAB_BUTTON_CLASS} pointer-coarse:min-w-10 ${
          expanded ? 'pointer-coarse:-ml-1' : ''
        } ${DRAWER_TAB_TONE[tone]}`}
      >
        {showChevrons && <Chevrons size={18} />}
        <VerticalLabel>{label}</VerticalLabel>
      </button>
    </div>
  );
}
