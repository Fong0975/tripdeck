import pool from '../../config/database';
import type { TripBackupData } from '../../types/backup';
import * as imageRepo from '../image';

import {
  type AddImageFn,
  type PendingImage,
  toPendingImages,
} from './pendingImages';

/** Links a trip image like any other, then makes it the trip's cover. */
const addCoverImage: AddImageFn = async (tripId, filename, title) => {
  const image = await imageRepo.addTripImage(tripId, filename, title);
  await pool.execute('UPDATE trips SET cover_image_id = ? WHERE id = ?', [
    image.id,
    tripId,
  ]);
  return image;
};

/**
 * Builds the pending-image entries for a trip's own images. The one chosen as
 * cover also updates the new trip, since its ID is only known once it has been
 * written. A choice that matches no image leaves the cover automatic.
 *
 * @param trip - The trip from the backup.
 * @param newTripId - The newly-inserted trip's ID.
 * @returns One pending image per trip image, in the same order.
 */
export function toPendingTripImages(
  trip: TripBackupData['trip'],
  newTripId: number,
): PendingImage[] {
  const coverId = typeof trip.cover === 'number' ? trip.cover : null;
  return toPendingImages(trip.images, newTripId, imageRepo.addTripImage).map(
    (pending, index) =>
      trip.images[index].id === coverId
        ? { ...pending, add: addCoverImage }
        : pending,
  );
}
