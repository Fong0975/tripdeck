import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Inbox } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import BarButton from './BarButton';

describe('BarButton', () => {
  it.each([
    { tone: undefined, expected: 'text-muted-foreground' },
    { tone: 'idle' as const, expected: 'text-muted-foreground' },
    { tone: 'expanded' as const, expected: 'bg-accent' },
    { tone: 'highlighted' as const, expected: 'border-primary' },
  ])('is coloured for the $tone tone', ({ tone, expected }) => {
    render(
      <BarButton icon={Inbox} tone={tone}>
        文字
      </BarButton>,
    );

    expect(screen.getByRole('button', { name: '文字' })).toHaveClass(expected);
  });

  it('forwards button attributes', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <BarButton icon={Inbox} aria-label='名稱' onClick={onClick}>
        文字
      </BarButton>,
    );

    await user.click(screen.getByRole('button', { name: '名稱' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
