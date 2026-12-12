import { useState } from 'react';

import { imageUrl } from '@/api/images';
import type { UploadedImage } from '@/types';

import RouteLine from './ui/RouteLine';

/**
 * A random photo from picsum.photos; the same seed always gets the same one.
 * Only the trip's number is sent, nothing that describes the trip or the app.
 */
function randomPhotoUrl(seed: number): string {
  return `https://picsum.photos/seed/trip-${seed}/800/450`;
}

interface Props {
  /** Id of the trip, picking its random photo. */
  tripId: number;
  /** The trip's own photo; a random one stands in when there is none. */
  image?: UploadedImage;
}

/**
 * The picture band on top of a trip card. The photo is decorative here, as the
 * card's title already names the trip. The route motif replaces a photo that
 * cannot be loaded, e.g. while offline.
 */
export default function TripCover({ tripId, image }: Props) {
  const src = image ? imageUrl(image.filename) : randomPhotoUrl(tripId);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  return failedSrc === src ? (
    <div className='flex aspect-video w-full items-center bg-muted px-10'>
      <RouteLine />
    </div>
  ) : (
    <img
      src={src}
      alt=''
      loading='lazy'
      referrerPolicy='no-referrer'
      onError={() => setFailedSrc(src)}
      className='aspect-video w-full bg-muted object-cover'
    />
  );
}
