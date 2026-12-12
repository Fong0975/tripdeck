import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { imageUrl } from '@/api/images';

import TripCover from './TripCover';

/** The decorative photo has no accessible role to query by. */
function getPhoto(container: HTMLElement): HTMLImageElement | null {
  return container.querySelector('img');
}

const UPLOADED = { id: 1, filename: 'a.jpg', title: 'Tower' };

describe('TripCover', () => {
  it.each([
    {
      description: 'the trip’s own photo when there is one',
      image: UPLOADED,
      expectedSrc: imageUrl('a.jpg'),
    },
    {
      description: 'a random photo seeded by the trip without one',
      image: undefined,
      expectedSrc: 'https://picsum.photos/seed/trip-7/800/450',
    },
  ])('shows $description', ({ image, expectedSrc }) => {
    const { container } = render(<TripCover tripId={7} image={image} />);

    expect(getPhoto(container)).toHaveAttribute('src', expectedSrc);
    expect(getPhoto(container)).toHaveAttribute(
      'referrerpolicy',
      'no-referrer',
    );
  });

  it.each([{ image: UPLOADED }, { image: undefined }])(
    'drops a photo that fails to load (%o)',
    ({ image }) => {
      const { container } = render(<TripCover tripId={7} image={image} />);

      fireEvent.error(getPhoto(container)!);

      expect(getPhoto(container)).not.toBeInTheDocument();
    },
  );
});
