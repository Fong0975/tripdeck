import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import ImageTile from './ImageTile';

describe('ImageTile', () => {
  it.each([
    {
      name: 'opens',
      tabs: 1,
      target: '放大檢視「Photo」',
      opened: 1,
      removed: 0,
    },
    { name: 'removes', tabs: 2, target: '刪除圖片', opened: 0, removed: 1 },
  ])(
    '$name the image from the keyboard',
    async ({ tabs, target, opened, removed }) => {
      const onOpen = vi.fn();
      const onRemove = vi.fn();
      const user = userEvent.setup();
      render(
        <ImageTile
          src='a.jpg'
          title='Photo'
          removeLabel='刪除圖片'
          onOpen={onOpen}
          onRemove={onRemove}
        />,
      );

      for (let i = 0; i < tabs; i += 1) {
        await user.tab();
      }
      expect(screen.getByRole('button', { name: target })).toHaveFocus();
      await user.keyboard('{Enter}');

      expect(onOpen).toHaveBeenCalledTimes(opened);
      expect(onRemove).toHaveBeenCalledTimes(removed);
    },
  );

  it.each([
    { name: 'marks the chosen cover', isCover: true, pinned: true },
    { name: 'marks the automatic cover', isCover: true, pinned: false },
    { name: 'leaves other images unmarked', isCover: false, pinned: false },
  ])('$name and toggles it', async ({ isCover, pinned }) => {
    const onToggle = vi.fn();
    const user = userEvent.setup();
    render(
      <ImageTile
        src='a.jpg'
        title='Photo'
        removeLabel='刪除圖片'
        onRemove={vi.fn()}
        cover={{ isCover, pinned, onToggle }}
      />,
    );
    const toggle = screen.getByRole('button', { name: '設為首頁圖片' });
    expect(toggle).toHaveAttribute('aria-pressed', String(pinned));
    expect(screen.queryAllByText('首頁圖片')).toHaveLength(isCover ? 1 : 0);

    await user.click(toggle);

    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('offers no open button without onOpen', () => {
    render(
      <ImageTile
        src='a.jpg'
        title='Photo'
        removeLabel='移除圖片'
        onRemove={vi.fn()}
      />,
    );

    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});
