import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import Button from './Button';

describe('Button', () => {
  it.each([
    { name: 'clicks when enabled', disabled: false, calls: 1 },
    { name: 'ignores clicks when disabled', disabled: true, calls: 0 },
  ])('$name', async ({ disabled, calls }) => {
    const onClick = vi.fn();
    render(
      <Button disabled={disabled} onClick={onClick}>
        go
      </Button>,
    );

    await userEvent.setup().click(screen.getByRole('button', { name: 'go' }));

    expect(onClick).toHaveBeenCalledTimes(calls);
  });

  it.each([
    { type: undefined, expected: 'button' },
    { type: 'submit' as const, expected: 'submit' },
  ])('has type $expected when given $type', ({ type, expected }) => {
    render(<Button type={type}>go</Button>);

    expect(screen.getByRole('button')).toHaveAttribute('type', expected);
  });
});
