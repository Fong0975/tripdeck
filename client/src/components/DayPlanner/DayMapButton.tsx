import { Map as MapIcon } from 'lucide-react';

import type { MapsAvailability } from '@/utils/mapsApi';
import { exhaustedMapTooltip } from '@/utils/mapsApi/exhaustedMapTooltip';

interface Props {
  availability: MapsAvailability;
  onClick: () => void;
}

const LABEL = '檢視當日地圖';

/**
 * Map icon button shown next to a day's notes-edit button. Hidden while the
 * feature is unavailable. Once today's quota is used up it stays visible but
 * inert, explaining why in its tooltip; `aria-disabled` is used instead of
 * `disabled` so the tooltip still shows and the button stays focusable.
 */
export default function DayMapButton({ availability, onClick }: Props) {
  if (availability.state === 'unavailable') {
    return null;
  }

  const exhausted = availability.state === 'exhausted';
  return (
    <button
      type='button'
      onClick={exhausted ? undefined : onClick}
      aria-label={LABEL}
      aria-disabled={exhausted}
      title={exhausted ? exhaustedMapTooltip(availability.resetAt) : LABEL}
      className={`flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors pointer-coarse:size-10 ${
        exhausted
          ? 'cursor-not-allowed opacity-50'
          : 'hover:bg-accent hover:text-foreground'
      }`}
    >
      <MapIcon size={14} />
    </button>
  );
}
