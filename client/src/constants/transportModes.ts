import { TRANSPORT_MODES, type TransportMode } from '@tripdeck/shared';
import {
  Bike,
  Car,
  CarTaxiFront,
  Footprints,
  Map as MapIcon,
  Plane,
  TrainFront,
  type LucideIcon,
} from 'lucide-react';

/** How a transport mode is displayed: its icons and a short label. */
export interface TransportModeMeta {
  /** Icon used by the interface. */
  icon: LucideIcon;
  /** Stand-in for the icon where only text can be drawn, e.g. export images. */
  emoji: string;
  label: string;
}

/**
 * Single source of truth for how each {@link TransportMode} is displayed
 * across the app (selection buttons, connection summaries, docx export).
 */
export const TRANSPORT_MODE_META: Record<TransportMode, TransportModeMeta> = {
  walk: { icon: Footprints, emoji: '🚶', label: '步行' },
  transit: { icon: TrainFront, emoji: '🚇', label: '大眾運輸' },
  drive: { icon: Car, emoji: '🚗', label: '開車' },
  bike: { icon: Bike, emoji: '🚲', label: '騎車' },
  taxi: { icon: CarTaxiFront, emoji: '🚕', label: '計程車／Uber' },
  flight: { icon: Plane, emoji: '✈️', label: '飛機' },
  other: { icon: MapIcon, emoji: '🗺️', label: '其他' },
};

/** A selectable transport mode together with its display meta. */
export interface TransportModeOption extends TransportModeMeta {
  value: TransportMode;
}

/** Every transport mode, in the shared {@link TRANSPORT_MODES} order. */
export const TRANSPORT_MODE_OPTIONS = TRANSPORT_MODES.map(
  (value): TransportModeOption => ({ value, ...TRANSPORT_MODE_META[value] }),
);

/**
 * Looks up a connection's display meta, falling back to the "other" entry
 * when the mode is missing or unrecognised (legacy or imported data).
 *
 * @param mode - The connection's transport mode, possibly null.
 * @returns The icon and label to display.
 */
export function getTransportModeMeta(
  mode: TransportMode | null,
): TransportModeMeta {
  return mode !== null && (TRANSPORT_MODES as readonly string[]).includes(mode)
    ? TRANSPORT_MODE_META[mode]
    : TRANSPORT_MODE_META.other;
}
