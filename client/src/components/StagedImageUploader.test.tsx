import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { getFileInput, selectFile } from '@/test-utils/queries';
import { setupUser } from '@/test-utils/render';

import StagedImageUploader from './StagedImageUploader';

describe('StagedImageUploader', () => {
  it('shows the add-image trigger and no thumbnails initially', () => {
    render(<StagedImageUploader onImagesChange={vi.fn()} />);

    expect(screen.getByText('新增圖片')).toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText('圖片標題（必填）'),
    ).not.toBeInTheDocument();
  });

  it('calls onImagesChange with an empty list on initial mount', () => {
    const onImagesChange = vi.fn();
    render(<StagedImageUploader onImagesChange={onImagesChange} />);

    expect(onImagesChange).toHaveBeenCalledWith([]);
  });

  it('shows the pending-file form after a file is selected', () => {
    const { container } = render(
      <StagedImageUploader onImagesChange={vi.fn()} />,
    );

    selectFile(container, new File(['a'], 'a.jpg', { type: 'image/jpeg' }));

    expect(screen.getByPlaceholderText('圖片標題（必填）')).toBeInTheDocument();
    expect(screen.getByText('加入圖片')).toBeInTheDocument();
    expect(screen.queryByText('新增圖片')).not.toBeInTheDocument();
  });

  it('shows a required-title error when confirming without a title', async () => {
    const user = setupUser();
    const { container } = render(
      <StagedImageUploader onImagesChange={vi.fn()} />,
    );
    selectFile(container, new File(['a'], 'a.jpg', { type: 'image/jpeg' }));

    await user.click(screen.getByText('加入圖片'));

    expect(screen.getByText('請輸入圖片標題')).toBeInTheDocument();
  });

  it('stages the image and reports it once a title is provided', async () => {
    const onImagesChange = vi.fn();
    const user = setupUser();
    const { container } = render(
      <StagedImageUploader onImagesChange={onImagesChange} />,
    );
    const file = new File(['a'], 'a.jpg', { type: 'image/jpeg' });
    selectFile(container, file);

    await user.type(
      screen.getByPlaceholderText('圖片標題（必填）'),
      'My Photo',
    );
    await user.click(screen.getByText('加入圖片'));

    expect(onImagesChange).toHaveBeenCalledWith([{ file, title: 'My Photo' }]);
    expect(screen.getByText('My Photo')).toBeInTheDocument();
    expect(screen.getByText('新增圖片')).toBeInTheDocument();
  });

  it.each([
    { name: 'no cover control', cover: false },
    { name: 'a cover control', cover: true },
  ])('offers the cover choice only with $name', async ({ cover }) => {
    const onChange = vi.fn();
    const user = setupUser();
    const { container } = render(
      <StagedImageUploader
        onImagesChange={vi.fn()}
        cover={cover ? { choice: 'auto', onChange } : undefined}
      />,
    );
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    const file = new File(['a'], 'a.jpg', { type: 'image/jpeg' });
    selectFile(container, file);
    await user.type(
      screen.getByPlaceholderText('圖片標題（必填）'),
      'My Photo',
    );
    await user.click(screen.getByText('加入圖片'));

    expect(screen.queryAllByRole('checkbox')).toHaveLength(cover ? 1 : 0);
    const toggles = screen.queryAllByRole('button', { name: '設為首頁圖片' });
    expect(toggles).toHaveLength(cover ? 1 : 0);
    if (cover) {
      await user.click(toggles[0]);
      expect(onChange).toHaveBeenCalledWith(file);
    }
  });

  it('clears the pending file without staging when the X button is clicked', async () => {
    const onImagesChange = vi.fn();
    const user = setupUser();
    const { container } = render(
      <StagedImageUploader onImagesChange={onImagesChange} />,
    );
    selectFile(container, new File(['a'], 'a.jpg', { type: 'image/jpeg' }));

    // The pending-file preview's clear button has no accessible name, so
    // it is identified by position: it's the only button besides the
    // text-identifiable '加入圖片' confirm button at this point.
    await user.click(screen.getAllByRole('button')[0]);

    expect(screen.getByText('新增圖片')).toBeInTheDocument();
    expect(onImagesChange).toHaveBeenCalledWith([]);
  });

  it('removes a staged image and reports the updated list', async () => {
    const onImagesChange = vi.fn();
    const user = setupUser();
    const { container } = render(
      <StagedImageUploader onImagesChange={onImagesChange} />,
    );
    selectFile(container, new File(['a'], 'a.jpg', { type: 'image/jpeg' }));
    await user.type(
      screen.getByPlaceholderText('圖片標題（必填）'),
      'My Photo',
    );
    await user.click(screen.getByText('加入圖片'));

    await user.click(screen.getByTitle('移除圖片'));

    expect(screen.queryByText('My Photo')).not.toBeInTheDocument();
    expect(onImagesChange).toHaveBeenLastCalledWith([]);
  });

  it('revokes the previous preview URL when a new file replaces a pending one', () => {
    const { container } = render(
      <StagedImageUploader onImagesChange={vi.fn()} />,
    );
    selectFile(container, new File(['a'], 'a.jpg', { type: 'image/jpeg' }));

    expect(URL.revokeObjectURL).not.toHaveBeenCalled();

    selectFile(container, new File(['b'], 'b.jpg', { type: 'image/jpeg' }));

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });

  it.each([
    { name: 'a pending preview', stage: false },
    { name: 'a staged thumbnail', stage: true },
  ])('revokes $name URL on unmount', async ({ stage }) => {
    const user = setupUser();
    const { container, unmount } = render(
      <StagedImageUploader onImagesChange={vi.fn()} />,
    );
    selectFile(container, new File(['a'], 'a.jpg', { type: 'image/jpeg' }));
    if (stage) {
      await user.type(
        screen.getByPlaceholderText('圖片標題（必填）'),
        'My Photo',
      );
      await user.click(screen.getByText('加入圖片'));
    }
    vi.mocked(URL.revokeObjectURL).mockClear();

    unmount();

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });

  it('does not stage anything when the file input change has no file', () => {
    const onImagesChange = vi.fn();
    const { container } = render(
      <StagedImageUploader onImagesChange={onImagesChange} />,
    );

    fireEvent.change(getFileInput(container), { target: { files: [] } });

    expect(
      screen.queryByPlaceholderText('圖片標題（必填）'),
    ).not.toBeInTheDocument();
    expect(onImagesChange).toHaveBeenLastCalledWith([]);
  });

  it('opens the file picker when the add-image button is clicked', async () => {
    const user = setupUser();
    const { container } = render(
      <StagedImageUploader onImagesChange={vi.fn()} />,
    );
    const fileInput = getFileInput(container);
    const clickSpy = vi.spyOn(fileInput, 'click');

    await user.click(screen.getByText('新增圖片'));

    expect(clickSpy).toHaveBeenCalledTimes(1);
  });
});
