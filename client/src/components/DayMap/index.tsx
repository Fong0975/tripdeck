import { useState } from 'react';

import FullScreenModal from '@/components/ui/FullScreenModal';

import DayMapPanel, { type DayMapPanelProps } from './DayMapPanel';

interface Props extends Pick<
  DayMapPanelProps,
  'tripId' | 'days' | 'unscheduledAttractions'
> {
  initialDayIndex: number;
  onClose: () => void;
}

/**
 * Full-screen trip map, opening on the day whose map button was clicked and
 * keeping its own day selection. Renders nothing when that day does not exist.
 */
export default function DayMapModal({
  initialDayIndex,
  onClose,
  ...panelProps
}: Props) {
  const [activeIndex, setActiveIndex] = useState(initialDayIndex);

  if (!panelProps.days[activeIndex]) {
    return null;
  }

  return (
    <FullScreenModal title='行程地圖' onClose={onClose}>
      <DayMapPanel
        {...panelProps}
        activeIndex={activeIndex}
        onSelectDay={setActiveIndex}
      />
    </FullScreenModal>
  );
}
