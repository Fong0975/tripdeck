import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { imageUrl } from '@/api/images';
import type { UploadedImage } from '@/types';

import ImageStrip from './ImageStrip';

describe('ImageStrip', () => {
  it('renders only the first 3 thumbnails plus an overflow count for more than 3 images', () => {
    const images: UploadedImage[] = Array.from({ length: 5 }, (_, i) => ({
      id: i + 1,
      filename: `img-${i + 1}.jpg`,
      title: `Img ${i + 1}`,
    }));

    render(<ImageStrip images={images} onOpenLightbox={vi.fn()} />);

    expect(screen.getByAltText('Img 1')).toHaveAttribute(
      'src',
      imageUrl('img-1.jpg'),
    );
    expect(screen.getByAltText('Img 3')).toBeInTheDocument();
    expect(screen.queryByAltText('Img 4')).not.toBeInTheDocument();
    expect(screen.getByText('+2')).toBeInTheDocument();
  });

  it.each([
    { name: 'by default', size: undefined, expected: 'size-7' },
    { name: 'when size is sm', size: 'sm', expected: 'size-7' },
    { name: 'when size is lg', size: 'lg', expected: 'size-24' },
  ] as const)('sizes the thumbnails $name', ({ size, expected }) => {
    const images: UploadedImage[] = [{ id: 1, filename: 'a.jpg', title: 'A' }];

    render(<ImageStrip images={images} onOpenLightbox={vi.fn()} size={size} />);

    expect(screen.getByAltText('A')).toHaveClass(expected);
  });

  it('does not show an overflow count for 3 or fewer images', () => {
    const images: UploadedImage[] = [
      { id: 1, filename: 'a.jpg', title: 'Img 1' },
      { id: 2, filename: 'b.jpg', title: 'Img 2' },
    ];

    render(<ImageStrip images={images} onOpenLightbox={vi.fn()} />);

    expect(screen.queryByText('+', { exact: false })).not.toBeInTheDocument();
  });

  it('calls onOpenLightbox when the thumbnail stack is clicked', async () => {
    const user = userEvent.setup();
    const onOpenLightbox = vi.fn();
    const images: UploadedImage[] = [
      { id: 1, filename: 'a.jpg', title: 'Img 1' },
    ];
    render(<ImageStrip images={images} onOpenLightbox={onOpenLightbox} />);

    await user.click(screen.getByRole('button', { name: /Img 1/ }));

    expect(onOpenLightbox).toHaveBeenCalledTimes(1);
  });

  it('does not bubble a click to the parent', async () => {
    const user = userEvent.setup();
    const onParentClick = vi.fn();
    const images: UploadedImage[] = [
      { id: 1, filename: 'a.jpg', title: 'Img 1' },
    ];
    render(
      <div onClick={onParentClick}>
        <ImageStrip images={images} onOpenLightbox={vi.fn()} />
      </div>,
    );

    await user.click(screen.getByRole('button', { name: /Img 1/ }));

    expect(onParentClick).not.toHaveBeenCalled();
  });
});
