import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import IconButton from './IconButton';

describe('IconButton', () => {
  it.each([
    { name: 'the label as tooltip', title: undefined, expected: '刪除' },
    { name: 'a custom tooltip', title: '刪除圖片', expected: '刪除圖片' },
  ])('is named by its label and shows $name', ({ title, expected }) => {
    render(
      <IconButton label='刪除' title={title}>
        <svg />
      </IconButton>,
    );

    const button = screen.getByRole('button', { name: '刪除' });
    expect(button).toHaveAttribute('title', expected);
    expect(button).toHaveAttribute('type', 'button');
  });
});
