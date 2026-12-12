import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import RandomCoverCheckbox from './RandomCoverCheckbox';

describe('RandomCoverCheckbox', () => {
  it.each([
    { choice: 'auto', checked: false, next: 'random' },
    { choice: 'random', checked: true, next: 'auto' },
    { choice: 3, checked: false, next: 'random' },
  ] as const)(
    'switches from $choice to $next',
    async ({ choice, checked, next }) => {
      const onChange = vi.fn();
      const user = userEvent.setup();
      render(<RandomCoverCheckbox cover={{ choice, onChange }} />);
      const checkbox = screen.getByRole('checkbox', {
        name: '首頁使用隨機圖片',
      });
      if (checked) {
        expect(checkbox).toBeChecked();
      } else {
        expect(checkbox).not.toBeChecked();
      }

      await user.click(checkbox);

      expect(onChange).toHaveBeenCalledWith(next);
    },
  );
});
