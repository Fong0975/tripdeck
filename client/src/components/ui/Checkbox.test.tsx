import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import Checkbox from './Checkbox';

describe('Checkbox', () => {
  it.each([
    { size: undefined, expected: 'size-4' },
    { size: 'md' as const, expected: 'size-4' },
    { size: 'lg' as const, expected: 'size-5' },
  ])('is $expected for size=$size', ({ size, expected }) => {
    render(<Checkbox aria-label='選項' size={size} className='mt-0.5' />);

    expect(screen.getByRole('checkbox', { name: '選項' })).toHaveClass(
      expected,
      'mt-0.5',
    );
  });

  it.each([
    { disabled: false, calls: 1 },
    { disabled: true, calls: 0 },
  ])(
    'reports a change $calls time(s) when disabled=$disabled',
    async ({ disabled, calls }) => {
      const onChange = vi.fn();
      const user = userEvent.setup();
      render(
        <Checkbox
          aria-label='選項'
          checked={false}
          disabled={disabled}
          onChange={onChange}
        />,
      );

      await user.click(screen.getByRole('checkbox'));

      expect(onChange).toHaveBeenCalledTimes(calls);
    },
  );
});
