import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import FieldGroup from './FieldGroup';

describe('FieldGroup', () => {
  it('names each group with its own label', () => {
    render(
      <>
        <FieldGroup label='圖片'>
          <button type='button'>新增圖片</button>
        </FieldGroup>
        <FieldGroup label='地區'>
          <button type='button'>新增地區</button>
        </FieldGroup>
      </>,
    );

    expect(
      within(screen.getByRole('group', { name: '圖片' })).getByRole('button'),
    ).toHaveTextContent('新增圖片');
    expect(
      within(screen.getByRole('group', { name: '地區' })).getByRole('button'),
    ).toHaveTextContent('新增地區');
  });
});
