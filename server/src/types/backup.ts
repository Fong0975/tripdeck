import type {
  Attraction,
  TripChecklist,
  TripContent,
  TripCoverChoice,
  UploadedImage,
} from '@tripdeck/shared';

/** Currently the only supported backup format version. */
export const BACKUP_FORMAT_VERSION = 1;

export interface BackupManifest {
  formatVersion: typeof BACKUP_FORMAT_VERSION;
  exportedAt: string;
  tripCount: number;
  trips: BackupManifestTripEntry[];
  /**
   * True when the zip's root also contains a `template.json` snapshot of
   * the global packing checklist template (only set by the automatic
   * system-wide backup, never by a manual per-trip export).
   */
  includesTemplate?: boolean;
  /**
   * True when the zip's root also contains a `categories.json` with every
   * attraction category (only set by the automatic system-wide backup).
   */
  includesCategories?: boolean;
}

export interface BackupManifestTripEntry {
  originalTripId: number;
  /** Folder name under `trips/` in the zip, e.g. "trip_12". */
  folder: string;
  title: string;
}

/**
 * A trip's content as stored in a backup. Backups made before attractions
 * could be unscheduled have no `unscheduledAttractions`.
 */
export type TripBackupContent = Omit<TripContent, 'unscheduledAttractions'> & {
  unscheduledAttractions?: Attraction[];
};

/** An attraction category as stored in a backup. */
export interface BackupCategory {
  /** The id `Attraction.categoryId` refers to inside the same backup. */
  id: number;
  name: string;
  emoji: string;
}

/**
 * Everything needed to recreate one trip as a new trip on import.
 * Reuses the existing API response shapes verbatim (rather than a
 * backup-specific structure) since they already carry every entity's
 * original numeric ID nested in place — exactly what import-time
 * old-ID -> new-ID remapping needs.
 */
export interface TripBackupData {
  trip: {
    id: number;
    title: string;
    destination: string | null;
    startDate: string;
    endDate: string;
    description: string | null;
    images: UploadedImage[];
    /**
     * An image id refers to one of `images`. Backups made before covers
     * could be chosen have none, which means `'auto'`.
     */
    cover?: TripCoverChoice;
  };
  content: TripBackupContent;
  /** Null when the trip has no checklist (no occasions) yet. */
  checklist: TripChecklist | null;
  /**
   * The categories the trip's attractions use. Backups made before
   * categories existed have none.
   */
  categories?: BackupCategory[];
}
