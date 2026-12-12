import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { imageUrl } from '@/api/images';
import { showToast } from '@/components/ui/toast';
import { makeImage } from '@/test-utils/fixtures';
import { getFileInput, selectFile } from '@/test-utils/queries';
import { setupUser } from '@/test-utils/render';

import ImageUploadSection from './ImageUploadSection';

vi.mock('@/components/ui/toast');

const images = [
  makeImage({ id: 1, filename: 'a.jpg', title: 'Photo A' }),
  makeImage({ id: 2, filename: 'b.jpg', title: 'Photo B' }),
];

// The lightbox's close button (rendered via createPortal into document.body)
// has no accessible label; the top-4 class is unique to it among the
// lightbox's close/prev/next buttons.
function getLightboxCloseButton(): HTMLElement {
  return document.body.querySelector('.top-4') as HTMLElement;
}

describe('ImageUploadSection', () => {
  it('shows the add-image trigger with no images', () => {
    render(
      <ImageUploadSection images={[]} onUpload={vi.fn()} onDelete={vi.fn()} />,
    );

    expect(screen.getByText('新增圖片')).toBeInTheDocument();
    expect(screen.queryAllByRole('img')).toHaveLength(0);
  });

  it('renders existing images as thumbnails', () => {
    render(
      <ImageUploadSection
        images={images}
        onUpload={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByAltText('Photo A')).toHaveAttribute(
      'src',
      imageUrl('a.jpg'),
    );
    expect(screen.getByAltText('Photo B')).toBeInTheDocument();
  });

  it.each([
    { name: 'without a cover control', imageList: images, cover: false },
    { name: 'with no images', imageList: [], cover: true },
  ])('offers no cover choice $name', ({ imageList, cover }) => {
    render(
      <ImageUploadSection
        images={imageList}
        onUpload={vi.fn()}
        onDelete={vi.fn()}
        cover={cover ? { choice: 'auto', onChange: vi.fn() } : undefined}
      />,
    );

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByText('設為首頁圖片')).not.toBeInTheDocument();
  });

  it('chooses the clicked image as cover', async () => {
    const onChange = vi.fn();
    const user = setupUser();
    render(
      <ImageUploadSection
        images={images}
        onUpload={vi.fn()}
        onDelete={vi.fn()}
        cover={{ choice: 'auto', onChange }}
      />,
    );

    await user.click(
      screen.getAllByRole('button', { name: '設為首頁圖片' })[1],
    );

    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('shows the pending-file form after a file is selected', () => {
    const { container } = render(
      <ImageUploadSection images={[]} onUpload={vi.fn()} onDelete={vi.fn()} />,
    );

    selectFile(container, new File(['a'], 'a.jpg', { type: 'image/jpeg' }));

    expect(screen.getByPlaceholderText('圖片標題（必填）')).toBeInTheDocument();
    expect(screen.getByText('確認上傳')).toBeInTheDocument();
    expect(screen.queryByText('新增圖片')).not.toBeInTheDocument();
  });

  it('requires a title before calling onUpload', async () => {
    const onUpload = vi.fn();
    const user = setupUser();
    const { container } = render(
      <ImageUploadSection images={[]} onUpload={onUpload} onDelete={vi.fn()} />,
    );
    selectFile(container, new File(['a'], 'a.jpg', { type: 'image/jpeg' }));

    await user.click(screen.getByText('確認上傳'));

    expect(screen.getByText('請輸入圖片標題')).toBeInTheDocument();
    expect(onUpload).not.toHaveBeenCalled();
  });

  it('calls onUpload and clears the form on success', async () => {
    const onUpload = vi.fn().mockResolvedValue(undefined);
    const user = setupUser();
    const { container } = render(
      <ImageUploadSection images={[]} onUpload={onUpload} onDelete={vi.fn()} />,
    );
    const file = new File(['a'], 'a.jpg', { type: 'image/jpeg' });
    selectFile(container, file);
    await user.type(
      screen.getByPlaceholderText('圖片標題（必填）'),
      'My Photo',
    );

    await user.click(screen.getByText('確認上傳'));

    expect(onUpload).toHaveBeenCalledWith(file, 'My Photo');
    expect(await screen.findByText('新增圖片')).toBeInTheDocument();
    expect(showToast).toHaveBeenCalledWith('success', '已上傳圖片。');
  });

  it('shows an error and keeps the form when onUpload rejects', async () => {
    const onUpload = vi.fn().mockRejectedValue(new Error('upload failed'));
    const user = setupUser();
    const { container } = render(
      <ImageUploadSection images={[]} onUpload={onUpload} onDelete={vi.fn()} />,
    );
    selectFile(container, new File(['a'], 'a.jpg', { type: 'image/jpeg' }));
    await user.type(
      screen.getByPlaceholderText('圖片標題（必填）'),
      'My Photo',
    );

    await user.click(screen.getByText('確認上傳'));

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith(
        'error',
        '上傳失敗，請確認檔案格式（支援 JPG、PNG、GIF、WebP）',
      ),
    );
    expect(screen.getByPlaceholderText('圖片標題（必填）')).toBeInTheDocument();
  });

  it.each([
    { name: 'deletes the image when confirmed', choice: '刪除', calls: [[1]] },
    { name: 'keeps the image when cancelled', choice: '取消', calls: [] },
  ])('$name', async ({ choice, calls }) => {
    const onDelete = vi.fn().mockResolvedValue(undefined);
    const user = setupUser();
    render(
      <ImageUploadSection
        images={images}
        onUpload={vi.fn()}
        onDelete={onDelete}
      />,
    );

    await user.click(screen.getAllByTitle('刪除圖片')[0]);
    expect(onDelete).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: choice }));

    expect(onDelete.mock.calls).toEqual(calls);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('opens the lightbox when an existing thumbnail is clicked and closes it via its close button', async () => {
    const user = setupUser();
    render(
      <ImageUploadSection
        images={images}
        onUpload={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    await user.click(screen.getByAltText('Photo A'));
    expect(screen.getByText('1 / 2')).toBeInTheDocument();

    await user.click(getLightboxCloseButton());

    expect(screen.queryByText('1 / 2')).not.toBeInTheDocument();
  });

  it('triggers the hidden file input when the upload trigger is clicked', () => {
    const clickSpy = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => {});
    const { container } = render(
      <ImageUploadSection images={[]} onUpload={vi.fn()} onDelete={vi.fn()} />,
    );

    fireEvent.click(screen.getByText('新增圖片'));

    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy.mock.instances[0]).toBe(getFileInput(container));
    clickSpy.mockRestore();
  });

  it('does nothing when the file input change event carries no files', () => {
    const { container } = render(
      <ImageUploadSection images={[]} onUpload={vi.fn()} onDelete={vi.fn()} />,
    );

    fireEvent.change(getFileInput(container), { target: { files: [] } });

    expect(
      screen.queryByPlaceholderText('圖片標題（必填）'),
    ).not.toBeInTheDocument();
    expect(screen.getByText('新增圖片')).toBeInTheDocument();
  });

  it('revokes the previous preview URL when the pending file is replaced', () => {
    vi.mocked(URL.createObjectURL)
      .mockReturnValueOnce('blob:first')
      .mockReturnValueOnce('blob:second');
    const { container } = render(
      <ImageUploadSection images={[]} onUpload={vi.fn()} onDelete={vi.fn()} />,
    );

    selectFile(container, new File(['a'], 'a.jpg', { type: 'image/jpeg' }));
    selectFile(container, new File(['b'], 'b.jpg', { type: 'image/jpeg' }));

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:first');
  });
});
